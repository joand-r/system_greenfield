import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificacionesService } from '@/modules/inicio/notificaciones/services/notificaciones.service';
import { ControlVehicularRepository } from '../repositories/control-vehicular.repository';
import {
  CrearPrestamoDto, CrearRevisionDto, CrearMantenimientoDto, CrearSiniestroDto,
  CerrarActividadDto, ValidarMantenimientoDto, CrearEntregaDto, CrearBajaDto, CrearIncidenciaDto, ActaFirmadaDto,
} from '../dto/actividad.dto';

@Injectable()
export class ControlVehicularService {
  constructor(
    private readonly repo: ControlVehicularRepository,
    private readonly notificaciones: NotificacionesService,
  ) {}

  /** Agrega a cada vehículo su lista de alertas vigentes (`alertas`) */
  async conAlertas<T extends { id: any }>(vehiculos: T[]): Promise<(T & { alertas: any[] })[]> {
    const todas = await this.repo.alertas(vehiculos.map((v) => Number(v.id)));
    return vehiculos.map((v) => ({ ...v, alertas: todas.filter((a) => Number(a.activo_id) === Number(v.id)) }));
  }

  async buscarVehiculos(q?: string) {
    return this.conAlertas(await this.repo.buscarVehiculos(q));
  }

  async obtenerVehiculo(id: number) {
    const v = await this.repo.obtenerVehiculo(id);
    if (!v) throw new NotFoundException('Vehículo no encontrado');
    return (await this.conAlertas([v]))[0];
  }

  listarActividades(f: { activo_id?: string; tipo?: string; estado?: string; limite?: string }) {
    return this.repo.listarActividades({
      activo_id: f.activo_id ? Number(f.activo_id) : undefined,
      tipo: f.tipo || undefined,
      estado: f.estado || undefined,
      limite: f.limite ? Number(f.limite) : undefined,
    });
  }

  async obtenerActividad(id: number) {
    const a = await this.repo.obtenerActividad(id);
    if (!a) throw new NotFoundException('Actividad no encontrada');
    return a;
  }

  opciones() {
    return this.repo.opciones();
  }

  /** Las reglas de la base (triggers) lanzan errores legibles: se devuelven tal cual al usuario */
  private async conReglas<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e: any) {
      if (e.code === 'P0001') throw new BadRequestException(e.message);
      if (e.code === '23503') throw new BadRequestException('Alguno de los datos elegidos (vehículo, comercial, taller…) ya no existe');
      if (e.code === '23514') throw new BadRequestException('Revisa las fechas y el kilometraje: algún valor no es válido');
      throw e;
    }
  }

  private async creada(id: number) {
    return this.obtenerActividad(id);
  }

  /** Persona de la actividad: la indicada o, si no se indicó, a quien está asignado el vehículo */
  private async personaDe<T extends { activo_id: number; personal_id?: number }>(dto: T): Promise<T> {
    if (dto.personal_id) return dto;
    return { ...dto, personal_id: (await this.repo.personaAsignada(dto.activo_id)) ?? undefined };
  }

  /** Préstamo normal: cualquier persona de Personal; no importa si el vehículo está asignado a otra */
  async crearPrestamo(dto: CrearPrestamoDto, usuarioId?: number, ip?: string) {
    if (!dto.personal_id) throw new BadRequestException('Selecciona a quién se presta el vehículo');
    const p = await this.repo.personal(dto.personal_id);
    if (!p) throw new BadRequestException('La persona elegida ya no existe en Personal');
    if (p.estado !== 'ACTIVO') throw new BadRequestException(`${p.nombre} está inactivo en Personal`);
    return this.creada(await this.conReglas(() => this.repo.crearPrestamo(dto, usuarioId, ip)));
  }

  async crearRevision(dto: CrearRevisionDto, usuarioId?: number, ip?: string) {
    if (!dto.detalle?.trim()) throw new BadRequestException('Escribe el detalle de la revisión');
    return this.creada(await this.conReglas(async () => this.repo.crearRevision(await this.personaDe(dto), usuarioId, ip)));
  }

  async crearMantenimiento(dto: CrearMantenimientoDto, usuarioId?: number, ip?: string) {
    if (!dto.detalles?.length) throw new BadRequestException('Agrega al menos un detalle de mantenimiento');
    return this.creada(await this.conReglas(async () => this.repo.crearMantenimiento(await this.personaDe(dto), usuarioId, ip)));
  }

  /** Todos los accesorios del formato deben quedar marcados (Tiene / No tiene) */
  private async exigirChecklistActa(items: { accesorio_id: number; tiene: boolean }[]) {
    const faltan = (await this.repo.accesoriosActa()).filter((a) => !items.some((i) => Number(i.accesorio_id) === Number(a.id)));
    if (faltan.length) throw new BadRequestException(`Marca el checklist completo. Falta: ${faltan.map((a) => a.nombre).join(', ')}`);
  }

  /** Acta de entrega: la camioneta debe estar disponible y la persona sin vehículo asignado */
  async crearEntrega(dto: CrearEntregaDto, usuarioId?: number, ip?: string) {
    const v = await this.repo.obtenerVehiculo(dto.activo_id);
    if (!v) throw new BadRequestException('El vehículo no existe');
    if (v.entrega_actual_id) throw new BadRequestException(`El vehículo ${v.placa} ya está asignado a ${v.comercial_actual}: dalo de baja antes de entregarlo`);
    if (!v.disponible_acta) {
      throw new BadRequestException(`El vehículo ${v.placa} no está disponible (${v.situacion === 'EN_TALLER' ? 'está en el taller' : 'tiene un préstamo abierto'})`);
    }
    if (Number(dto.kilometraje) < Number(v.kilometraje_actual)) {
      throw new BadRequestException(`El kilometraje no puede ser menor al último registrado (${v.kilometraje_actual})`);
    }
    const p = await this.repo.personal(dto.personal_id);
    if (!p) throw new BadRequestException('La persona elegida ya no existe en Personal');
    if (p.estado !== 'ACTIVO') throw new BadRequestException(`${p.nombre} está inactivo en Personal`);
    await this.exigirChecklistActa(dto.accesorios || []);
    return this.creada(await this.conReglas(() => this.repo.crearEntrega(dto, v, usuarioId, ip)));
  }

  /** Baja: solo si el vehículo tiene una asignación vigente */
  async crearBaja(dto: CrearBajaDto, usuarioId?: number, ip?: string) {
    const e = await this.repo.entregaVigente(dto.activo_id);
    if (!e) throw new BadRequestException('Este vehículo no tiene una asignación vigente para dar de baja');
    // La baja se hace con el vehículo a la vista (checklist y fotos): no puede estar prestado ni en el taller
    const v = await this.repo.obtenerVehiculo(dto.activo_id);
    if (v?.situacion === 'EN_PRESTAMO') throw new BadRequestException(`El vehículo ${v.placa} tiene un préstamo abierto: registra primero su devolución`);
    if (v?.situacion === 'EN_TALLER') throw new BadRequestException(`El vehículo ${v.placa} está en el taller: registra primero su retorno`);
    await this.exigirChecklistActa(dto.accesorios || []);
    const creada = this.creada(await this.conReglas(() => this.repo.crearBaja(dto, Number(e.id), Number(e.personal_id), usuarioId, ip)));
    await this.notificaciones.notificarPersonal(e.personal_id, {
      tipo: 'BAJA_VEHICULO',
      titulo: 'Se dio de baja tu camioneta',
      mensaje: `La camioneta ${v?.placa ?? ''} ya no está asignada a ti.`.replace(/\s+/g, ' '),
      ruta: '/admin/panel/mi-vehiculo',
    });
    return creada;
  }

  /** Incidencia: la persona es a quien está asignada la camioneta y el kilometraje es el último registrado */
  async crearIncidencia(dto: CrearIncidenciaDto, usuarioId?: number, ip?: string) {
    const v = await this.repo.obtenerVehiculo(dto.activo_id);
    if (!v) throw new BadRequestException('La camioneta no existe');
    if (!dto.descripcion?.trim()) throw new BadRequestException('Describe brevemente lo que viste');
    const personal_id = (await this.repo.personaAsignada(dto.activo_id)) ?? undefined;
    return this.creada(
      await this.conReglas(() =>
        this.repo.crearIncidencia({ ...dto, personal_id, kilometraje: Number(v.kilometraje_actual), motivo: dto.descripcion.trim() }, usuarioId, ip),
      ),
    );
  }

  async crearSiniestro(dto: CrearSiniestroDto, usuarioId?: number, ip?: string) {
    const d: CrearSiniestroDto = { ...dto, terceros: dto.terceros ?? [] };

    // Conductor: si conducía la persona asignada se usa su nombre; si no, es obligatorio escribirlo
    const conPersona = await this.personaDe(d);
    d.personal_id = conPersona.personal_id;
    if (d.conductor_es_comercial) {
      if (!d.personal_id) throw new BadRequestException('Este vehículo no tiene a nadie asignado: indica el nombre del conductor');
      d.conductor_nombre = await this.repo.nombreDePersonal(d.personal_id);
    }
    if (!d.conductor_nombre?.trim()) throw new BadRequestException('Indica el nombre del conductor');

    // Daño a tercero: tipo y descripción obligatorios; los vehículos solo existen con daño a tercero
    if (d.danio_tercero) {
      if (!d.danio_tipo) throw new BadRequestException('Elige si el daño es público, privado o ambos');
      if (!d.danio_descripcion?.trim()) throw new BadRequestException('Describe el daño a tercero');
    } else {
      d.danio_tipo = undefined;
      d.danio_descripcion = undefined;
      d.terceros = [];
    }
    return this.creada(await this.conReglas(() => this.repo.crearSiniestro(d, usuarioId, ip)));
  }

  async cerrar(id: number, dto: CerrarActividadDto, usuarioId?: number, ip?: string) {
    const tipo = await this.repo.tipoDe(id);
    if (!tipo) throw new NotFoundException('Actividad no encontrada');
    if (tipo === 'REVISION' || tipo === 'SINIESTRO' || tipo === 'BAJA' || tipo === 'INCIDENCIA') throw new BadRequestException('Esta actividad no se cierra: ya queda finalizada al registrarla');
    if (tipo === 'ENTREGA') throw new BadRequestException('Una asignación se cierra registrando la baja del vehículo');
    if (tipo === 'TRASPASO') throw new BadRequestException('Los traspasos ya no se usan: registra la baja y una nueva entrega');
    await this.conReglas(() => this.repo.cerrar(tipo, id, dto, usuarioId, ip));
    return this.creada(id);
  }

  async validarMantenimiento(id: number, dto: ValidarMantenimientoDto, usuarioId?: number, ip?: string) {
    if ((await this.repo.tipoDe(id)) !== 'MANTENIMIENTO') throw new BadRequestException('Solo se validan mantenimientos');
    await this.conReglas(() => this.repo.validarMantenimiento(id, dto, usuarioId, ip));
    return this.creada(id);
  }

  /** Sube la foto o PDF del acta de entrega ya firmada (se puede reemplazar) */
  async subirActaFirmada(id: number, dto: ActaFirmadaDto, usuarioId?: number, ip?: string) {
    const a: any = await this.repo.obtenerActividad(id);
    if (!a) throw new NotFoundException('Actividad no encontrada');
    if (a.tipo !== 'ENTREGA') throw new BadRequestException('Solo las actas de entrega llevan el acta firmada');
    if (a.estado === 'ANULADA') throw new BadRequestException('Esta acta está anulada');
    if (a.origen === 'CARGA_INICIAL') throw new BadRequestException('Esta asignación viene de la carga inicial y no tiene acta impresa');
    await this.repo.guardarActaFirmada(id, dto.url.trim(), usuarioId, ip);
    return this.creada(id);
  }

  async anular(id: number, usuarioId?: number, ip?: string) {
    const tipo = await this.repo.tipoDe(id);
    if (tipo === 'BAJA') throw new BadRequestException('Una baja no se anula: registra una nueva entrega');
    if (tipo === 'ENTREGA' && (await this.repo.bajaDeEntrega(id))) {
      throw new BadRequestException('Esta entrega ya tiene una baja: no se puede anular');
    }
    if (!(await this.repo.anular(id, usuarioId, ip))) throw new NotFoundException('Actividad no encontrada');
    return this.creada(id);
  }
}
