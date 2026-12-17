import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { SolicitudRepository } from '../repositories/solicitud.repository';
import { ControlVehicularService } from '@/modules/vehiculos/control-vehicular/services/control-vehicular.service';
import { NotificacionesService } from '@/modules/inicio/notificaciones/services/notificaciones.service';
import { AgendarSolicitudDto, CrearSolicitudDto, RechazarSolicitudDto, ReservarSolicitudDto } from '../dto/solicitud.dto';

const EN_TRAMITE = ['PENDIENTE', 'FIRMADA', 'RESERVADA'];

@Injectable()
export class SolicitudService {
  constructor(
    private readonly repo: SolicitudRepository,
    private readonly vehicular: ControlVehicularService,
    private readonly notificaciones: NotificacionesService,
  ) {}

  /** "2026-11-25" → "25 de noviembre" */
  private fechaLarga(f: unknown): string {
    const [y, m, d] = String(f instanceof Date ? f.toISOString() : f).slice(0, 10).split('-').map(Number);
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return y && m && d ? `${d} de ${meses[m - 1]}` : String(f);
  }

  /** Push al comercial: su mantenimiento ya quedó aprobado y con fecha */
  private async avisarProgramada(s: any) {
    // Si el encargado la registró sin responsable asignado, la "persona" es él mismo: no se le avisa
    if (s.origen === 'ENCARGADO' && Number(s.comercial_id) === Number(s.creada_por)) return;
    const hora = s.hora_agenda_inicio ? `a las ${String(s.hora_agenda_inicio).slice(0, 5)}` : '';
    await this.notificaciones.notificar(s.comercial_id, {
      tipo: 'MANTENIMIENTO_PROGRAMADO',
      titulo: 'Mantenimiento aprobado y programado',
      mensaje: `Mantenimiento el ${this.fechaLarga(s.fecha_agenda)} ${hora}${s.taller ? ` en ${s.taller}` : ''}`.replace(/\s+/g, ' '),
      ruta: '/admin/panel/mi-vehiculo',
    });
  }

  private async avisarRechazada(s: any) {
    if (s.origen === 'ENCARGADO' && Number(s.comercial_id) === Number(s.creada_por)) return;
    await this.notificaciones.notificar(s.comercial_id, {
      tipo: 'MANTENIMIENTO_RECHAZADO',
      titulo: 'Solicitud de mantenimiento rechazada',
      mensaje: `Tu solicitud ${s.codigo} para la camioneta ${s.placa} no fue aprobada.${s.motivo_rechazo ? ` Motivo: ${s.motivo_rechazo}` : ''}`,
      ruta: '/admin/panel/mi-vehiculo',
    });
  }

  /** Errores de la base (índices y triggers) en lenguaje claro */
  private async conReglas<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e: any) {
      if (e.code === '23505') throw new BadRequestException('Este vehículo ya tiene una solicitud en trámite. Espera a que se complete o cancélala.');
      if (e.code === 'P0001') throw new BadRequestException(e.message);
      if (e.code === '23503') throw new BadRequestException('Alguno de los datos elegidos (taller, servicio…) ya no existe');
      if (e.code === '23514') throw new BadRequestException('Revisa los datos: algún valor no es válido');
      throw e;
    }
  }

  /** Rutinario y/o reparación, o un servicio menor (que va solo: no se combina con los otros) */
  private validarServicio(dto: CrearSolicitudDto, verbo: 'requiere' | 'requieres') {
    if (dto.es_menor && (dto.es_rutinario || dto.es_reparacion)) throw new BadRequestException('El servicio menor va solo: no se combina con rutinario ni reparación');
    if (!dto.es_menor && !dto.es_rutinario && !dto.es_reparacion) throw new BadRequestException(`Elige qué servicio ${verbo}: rutinario, reparación, ambos o un servicio menor`);
  }

  async obtener(id: number) {
    const s = await this.repo.obtener(id);
    if (!s) throw new NotFoundException('Solicitud no encontrada');
    // Alertas que le importan al operador: las del kilometraje y las de esta solicitud
    const alertas = (await this.vehicular.conAlertas([{ id: s.activo_id }]))[0].alertas.filter((a: any) => a.tipo === 'KM' || Number(a.solicitud_id) === Number(s.id));
    return { ...s, alertas };
  }

  // ───────────── Comercial ("Mi vehículo") ─────────────

  async miVehiculo(usuarioId: number) {
    const [vehiculos, solicitudes] = await Promise.all([
      this.repo.vehiculosDelComercial(usuarioId),
      this.repo.listar({ comercial_id: usuarioId }),
    ]);
    return {
      vehiculos: await this.vehicular.conAlertas(vehiculos),
      // Una persona puede tener varios vehículos: la solicitud en trámite se mira vehículo por vehículo
      solicitudes_activas: solicitudes.filter((s) => EN_TRAMITE.includes(s.estado)),
      solicitud_activa: solicitudes.find((s) => EN_TRAMITE.includes(s.estado)) ?? null,
      solicitudes,
    };
  }

  /** Datos con los que se prellena el formulario: vehículo del comercial y su último mantenimiento */
  async preparar(usuarioId: number, activoId: number) {
    const vehiculo = (await this.repo.vehiculosDelComercial(usuarioId)).find((v) => Number(v.id) === activoId);
    if (!vehiculo) throw new ForbiddenException('Ese vehículo no está asignado a ti');
    return { vehiculo: (await this.vehicular.conAlertas([vehiculo]))[0], ultima: await this.repo.ultimoMantenimiento(activoId) };
  }

  async crear(usuarioId: number, activoId: number, dto: CrearSolicitudDto, ip?: string) {
    // El vehículo y el comercial salen del usuario logueado, nunca de lo que mande el navegador
    const vehiculo = (await this.repo.vehiculosDelComercial(usuarioId)).find((v) => Number(v.id) === activoId);
    if (!vehiculo) throw new ForbiddenException('Ese vehículo no está asignado a ti');
    this.validarServicio(dto, 'requieres');
    if (dto.kilometraje < vehiculo.kilometraje_actual) {
      throw new BadRequestException(`El kilometraje no puede ser menor al último registrado (${vehiculo.kilometraje_actual} km)`);
    }
    const abierta = (await this.repo.listar({ activo_id: activoId })).find((s) => EN_TRAMITE.includes(s.estado));
    if (abierta) throw new BadRequestException(`El vehículo ${vehiculo.placa} ya tiene la solicitud ${abierta.codigo} en trámite. Espera a que se complete o cancélala.`);
    const id = await this.conReglas(() => this.repo.crear(dto, usuarioId, activoId, ip));
    return this.obtener(id);
  }

  async cancelar(usuarioId: number, id: number, ip?: string) {
    const s = await this.obtener(id);
    if (Number(s.comercial_id) !== Number(usuarioId)) throw new ForbiddenException('Esta solicitud no es tuya');
    // El servicio menor nace listo para ingresar al taller, así que también se puede cancelar en ese estado
    if (!(await this.repo.cambiarEstado(id, s.es_menor ? ['PENDIENTE', 'RESERVADA'] : ['PENDIENTE'], { estado: 'CANCELADA' }, usuarioId, ip))) {
      throw new BadRequestException(s.es_menor ? 'Este servicio ya ingresó al taller y no se puede cancelar' : 'Solo se puede cancelar una solicitud pendiente');
    }
    return this.obtener(id);
  }

  // ───────────── Operador (Control Vehicular) ─────────────

  async cantidadPorAtender() {
    return { cantidad: await this.repo.contarPorAtender() };
  }

  /** Datos con los que se prellena el formulario cuando lo llena el encargado: cualquier vehículo y su último mantenimiento */
  async prepararOperador(activoId: number) {
    return { vehiculo: await this.vehicular.obtenerVehiculo(activoId), ultima: await this.repo.ultimoMantenimiento(activoId) };
  }

  /**
   * El encargado registra un mantenimiento: sigue el mismo camino que la solicitud de un comercial
   * (hoja en PDF → firma → validar y agendar → ingreso al taller → retorno → validación de la factura).
   * La persona de la hoja es a quien está asignado el vehículo; si no tiene a nadie, el propio encargado.
   */
  async crearComoEncargado(usuarioId: number, activoId: number, dto: CrearSolicitudDto, ip?: string) {
    const vehiculo = await this.repo.vehiculo(activoId);
    if (!vehiculo) throw new NotFoundException('Vehículo no encontrado');
    this.validarServicio(dto, 'requiere');
    if (dto.kilometraje < vehiculo.kilometraje_actual) {
      throw new BadRequestException(`El kilometraje no puede ser menor al último registrado (${vehiculo.kilometraje_actual} km)`);
    }
    if (vehiculo.situacion === 'EN_TALLER') throw new BadRequestException(`El vehículo ${vehiculo.placa} ya está en el taller`);
    const abierta = (await this.repo.listar({ activo_id: activoId })).find((s) => EN_TRAMITE.includes(s.estado));
    if (abierta) throw new BadRequestException(`El vehículo ${vehiculo.placa} ya tiene la solicitud ${abierta.codigo} en trámite`);
    const comercialId = Number(vehiculo.comercial_actual_id) || usuarioId;
    const id = await this.conReglas(() =>
      this.repo.crear(dto, comercialId, activoId, ip, { origen: 'ENCARGADO', creada_por: usuarioId, colaborador_nombre: vehiculo.comercial_actual ?? null }),
    );
    return this.obtener(id);
  }

  listar(f: { estado?: string; activo_id?: string }) {
    return this.repo.listar({ estado: f.estado || undefined, activo_id: f.activo_id ? Number(f.activo_id) : undefined });
  }

  private async transicion(id: number, desde: string[], campos: Record<string, any>, msg: string, usuarioId?: number, ip?: string) {
    await this.obtener(id);
    if (!(await this.conReglas(() => this.repo.cambiarEstado(id, desde, campos, usuarioId, ip)))) throw new BadRequestException(msg);
    return this.obtener(id);
  }

  async reservar(id: number, dto: ReservarSolicitudDto, usuarioId?: number, ip?: string) {
    if (dto.hora_agenda_fin && dto.hora_agenda_fin <= dto.hora_agenda_inicio) {
      throw new BadRequestException('La hora de fin debe ser posterior a la de inicio');
    }
    const s = await this.transicion(
      id, ['FIRMADA'],
      { estado: 'RESERVADA', fecha_agenda: dto.fecha_agenda, hora_agenda_inicio: dto.hora_agenda_inicio, hora_agenda_fin: dto.hora_agenda_fin ?? null, reservada_at: new Date() },
      'Solo se puede reservar una solicitud firmada', usuarioId, ip,
    );
    await this.avisarProgramada(s);
    return s;
  }

  /** Un solo paso: la hoja ya está firmada y se agenda con el taller (PENDIENTE → RESERVADA) */
  async agendar(id: number, dto: AgendarSolicitudDto, usuarioId?: number, ip?: string) {
    if (dto.hora_agenda_fin && dto.hora_agenda_fin <= dto.hora_agenda_inicio) {
      throw new BadRequestException('La hora de fin debe ser posterior a la de inicio');
    }
    const ahora = new Date();
    const s = await this.transicion(
      id, ['PENDIENTE', 'FIRMADA'],
      {
        estado: 'RESERVADA', firmada_at: ahora, firmada_por: usuarioId ?? null, firmado_url: dto.firmado_url ?? null,
        fecha_agenda: dto.fecha_agenda, hora_agenda_inicio: dto.hora_agenda_inicio, hora_agenda_fin: dto.hora_agenda_fin ?? null, reservada_at: ahora,
      },
      'Solo se puede agendar una solicitud pendiente o firmada', usuarioId, ip,
    );
    await this.avisarProgramada(s);
    return s;
  }

  async rechazar(id: number, dto: RechazarSolicitudDto, usuarioId?: number, ip?: string) {
    const s = await this.transicion(id, EN_TRAMITE, { estado: 'RECHAZADA', motivo_rechazo: dto.motivo.trim() }, 'Esta solicitud ya no se puede rechazar', usuarioId, ip);
    await this.avisarRechazada(s);
    return s;
  }

  /** Crea la actividad de MANTENIMIENTO con los datos de la solicitud reservada */
  async convertir(id: number, usuarioId?: number, ip?: string) {
    const s = await this.obtener(id);
    if (s.estado !== 'RESERVADA') throw new BadRequestException(s.es_menor ? 'Este servicio menor ya no está pendiente de ingreso' : 'Reserva la fecha antes de convertirla en mantenimiento');
    // Si el vehículo ya registró más km que la solicitud (p. ej. una devolución), se usa el mayor: el km nunca retrocede
    const veh = await this.vehicular.obtenerVehiculo(Number(s.activo_id));
    const km = Math.max(Number(s.kilometraje) || 0, Number(veh?.kilometraje_actual) || 0);
    // El ingreso al taller se registra con la fecha y hora reales de este momento (la agenda es solo la cita)
    const z = { timeZone: 'America/La_Paz' };
    const ahora = new Date();
    const fechaIngreso = ahora.toLocaleDateString('en-CA', z);
    const horaIngreso = ahora.toLocaleTimeString('en-GB', { ...z, hour: '2-digit', minute: '2-digit' });
    const actividad = await this.vehicular.crearMantenimiento(
      {
        activo_id: s.activo_id, kilometraje: km, // la persona es a quien está asignado el vehículo
        fecha_inicio: fechaIngreso, hora_inicio: horaIngreso,
        observacion: [s.es_rutinario && 'Mantenimiento rutinario', s.es_reparacion && 'Reparación', s.es_menor && 'Servicio menor', s.observaciones].filter(Boolean).join(' · '),
        taller_id: s.taller_id,
        detalles: s.detalles.map((d: any) => ({ tipo_mantenimiento_id: d.tipo_mantenimiento_id, nota: d.nota ?? undefined })),
      } as any,
      usuarioId, ip,
    );
    // Si no se pudo marcar la solicitud como completada, se anula el mantenimiento para no dejarlo duplicado
    let marcada = false;
    try {
      marcada = await this.repo.cambiarEstado(id, ['RESERVADA'], { estado: 'COMPLETADA', actividad_id: actividad.id }, usuarioId, ip);
    } finally {
      if (!marcada) await this.vehicular.anular(Number(actividad.id), usuarioId, ip).catch(() => undefined);
    }
    if (!marcada) throw new BadRequestException('La solicitud cambió mientras se registraba el ingreso. Revísala e intenta de nuevo');
    return this.obtener(id);
  }
}
