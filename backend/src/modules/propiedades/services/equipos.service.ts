import type { Fila } from '@/database/fila';
import { Injectable } from '@nestjs/common';
import { decimal, entero, fecha, lineas, mal, texto } from '../domain/validadores';
import { NOMBRE_TANQUE } from '../domain/constantes';
import { PropiedadesContexto, Ctx, Usuario } from './contexto.service';
import { PersonasRepository } from '../repositories/personas.repository';
import { EquiposRepository } from '../repositories/equipos.repository';
import { InventarioService } from './inventario.service';
import type {
  HabilitarEquipoDto,
  GuardarEquipoDto,
  CambiarEstadoEquipoDto,
  RegistrarBitacoraDto,
  GuardarTareaDto,
  RegistrarMantenimientoDto,
  RegistrarCargaDto,
} from '../dto/equipos.dto';

@Injectable()
export class EquiposService {
  constructor(
    private readonly ctx: PropiedadesContexto,
    private readonly personas: PersonasRepository,
    private readonly equipos: EquiposRepository,
    private readonly inventarioServicio: InventarioService,
  ) {}

  private async codigoEquipo(x: Ctx, v: unknown, exceptoId?: number): Promise<string> {
    const c = (texto(v, 'El código del equipo', { max: 30, requerido: true }) as string)
      .toUpperCase()
      .replace(/\s+/g, ' ');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(c)) mal('El código solo puede tener letras, números y los signos - _ . /');
    const dup = await this.equipos.buscarEquipoPorCodigo(x.c, c, exceptoId ?? null);
    if (dup.rows.length) mal(`Ya existe un equipo con el código ${c}`);
    return c;
  }

  habilitarEquipo(u: Usuario, d: HabilitarEquipoDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const activoId = entero(d?.activoId, 'El activo') as number;
      await this.ctx.fila(
        this.equipos.activoEsMaquinaria(x.c, activoId),
        'El activo no existe o no es maquinaria ni vehículo',
      );
      const ya = await this.equipos.equipoDeActivo(x.c, activoId);
      if (ya.rows[0]) mal('Ese activo ya es un equipo');
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.ctx.enAlcance(x, lugarId);
      const codigo = await this.codigoEquipo(x, d?.codigo);
      const medidor = d?.tipoMedidor === 'km' ? 'km' : 'horas';
      const r = await this.equipos.insertarEquipo(
        x.c,
        activoId,
        lugarId,
        codigo,
        await this.ctx.valorLista(x, entero(d?.claseId, 'La clase', true), 'clase_equipo', 'La clase'),
        medidor,
        decimal(d?.lecturaInicial ?? 0, 'La lectura inicial', { min: 0 }),
        entero(d?.combustibleItemId, 'El combustible', true),
        decimal(d?.consumoRef, 'El consumo de referencia', { mayorQueCero: true, opcional: true }),
        entero(d?.responsableId, 'El responsable', true),
        texto(d?.nroMotor, 'El Nro. de motor', { max: 60 }),
      );
      await this.ctx.audCrear(x, 'prop_equipo', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  guardarEquipo(u: Usuario, id: number, d: GuardarEquipoDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      await this.ctx.lugarDeEquipo(x, id);
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.ctx.enAlcance(x, lugarId);
      const codigo = d?.codigo != null ? await this.codigoEquipo(x, d.codigo, id) : null;
      const antes = await this.ctx.foto(x, 'prop_equipo', id);
      await this.equipos.actualizarEquipo(
        x.c,
        lugarId,
        await this.ctx.valorLista(x, entero(d?.claseId, 'La clase', true), 'clase_equipo', 'La clase'),
        d?.tipoMedidor === 'km' ? 'km' : 'horas',
        decimal(d?.lecturaInicial ?? 0, 'La lectura inicial', { min: 0 }),
        entero(d?.combustibleItemId, 'El combustible', true),
        decimal(d?.consumoRef, 'El consumo de referencia', { mayorQueCero: true, opcional: true }),
        entero(d?.responsableId, 'El responsable', true),
        id,
        codigo,
        d?.nroMotor !== undefined,
        texto(d?.nroMotor, 'El Nro. de motor', { max: 60 }),
      );
      await this.ctx.audCambio(x, 'prop_equipo', id, antes);
      return { ok: true };
    });
  }

  cambiarEstadoEquipo(u: Usuario, id: number, d: CambiarEstadoEquipoDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      await this.ctx.lugarDeEquipo(x, id);
      const estado = String(d?.estado);
      if (!['operativo', 'mantenimiento', 'fuera_servicio', 'baja'].includes(estado)) mal('El estado no es válido');
      const antes = await this.ctx.foto(x, 'prop_equipo', id);
      await this.equipos.cambiarEstado(x.c, estado, id);
      await this.ctx.audCambio(x, 'prop_equipo', id, antes);
      return { ok: true };
    });
  }

  private async operadorDelEquipo(x: Ctx, valor: unknown, lugarId: number, requerido = false): Promise<number | null> {
    const id = entero(valor, 'El operador', true);
    if (id == null) {
      if (requerido) mal('Elige el operador que carga el combustible');
      return null;
    }
    const f = await this.ctx.fila(this.personas.tipoEstadoYLugarDePersona(x.c, id), 'El operador no existe');
    if (f.tipo !== 'operador' || f.l !== lugarId) mal('Elige un operador de la propiedad del equipo');
    if (!f.activo) mal('Ese operador está inactivo');
    return id;
  }

  registrarBitacora(u: Usuario, d: RegistrarBitacoraDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const equipoId = entero(d?.equipoId, 'El equipo') as number;
      const lugarEquipo = await this.ctx.lugarDeEquipo(x, equipoId);
      const operadorId = await this.operadorDelEquipo(x, d?.operadorId, lugarEquipo);
      const li = decimal(d?.lecturaInicial, 'La lectura inicial', { min: 0 }) as number;
      const lf = decimal(d?.lecturaFinal, 'La lectura final', { min: 0 }) as number;
      if (lf < li) mal('La lectura final no puede ser menor que la inicial');
      const r = await this.equipos.insertarBitacora(
        x.c,
        equipoId,
        fecha(d?.fecha, 'La fecha'),
        operadorId,
        texto(d?.origen, 'El origen', { max: 80 }),
        texto(d?.destino, 'El destino', { max: 80 }),
        entero(d?.loteId, 'El lote', true),
        texto(d?.labor, 'La labor', { max: 80 }),
        li,
        lf,
        texto(d?.nota, 'La nota', { max: 300 }),
        x.userId,
      );
      await this.ctx.audCrear(x, 'prop_bitacora_equipo', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  guardarTarea(u: Usuario, d: GuardarTareaDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const nombre = texto(d?.nombre, 'El nombre de la tarea', { max: 120, requerido: true }) as string;
      const cadaValor = decimal(d?.cadaValor, 'El intervalo (horas/km)', { mayorQueCero: true, opcional: true });
      const cadaDias = decimal(d?.cadaDias, 'El intervalo en días', { mayorQueCero: true, opcional: true });
      if (cadaValor == null && cadaDias == null) mal('Indica cada cuánto se repite (horas/km o días)');
      const ultimaFecha = fecha(d?.ultimaFecha, 'La última vez', true);
      const ultimaLectura = decimal(d?.ultimaLectura, 'La última lectura', { min: 0, opcional: true });
      let id: number;
      let antes: Fila | null = null;
      if (d?.id) {
        id = entero(d.id, 'La tarea') as number;
        const t = await this.ctx.fila(this.equipos.equipoDeTarea(x.c, id), 'La tarea no existe');
        await this.ctx.lugarDeEquipo(x, t.e);
        antes = await this.ctx.foto(x, 'prop_plan_tarea', id);
        await this.equipos.actualizarTarea(
          x.c,
          nombre,
          cadaValor,
          cadaDias,
          ultimaFecha,
          ultimaLectura,
          d?.activo !== false,
          id,
        );
      } else {
        const equipoId = entero(d?.equipoId, 'El equipo') as number;
        await this.ctx.lugarDeEquipo(x, equipoId);
        const r = await this.equipos.insertarTarea(
          x.c,
          equipoId,
          nombre,
          cadaValor,
          cadaDias,
          ultimaFecha,
          ultimaLectura,
          d?.activo !== false,
        );
        id = r.rows[0].id;
      }
      if (d?.id) await this.ctx.audCambio(x, 'prop_plan_tarea', id, antes);
      else await this.ctx.audCrear(x, 'prop_plan_tarea', id);
      return { ok: true, id };
    });
  }

  alternarTarea(u: Usuario, id: number, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const t = await this.ctx.fila(this.equipos.equipoDeTarea(x.c, id), 'La tarea no existe');
      await this.ctx.lugarDeEquipo(x, t.e);
      const antes = await this.ctx.foto(x, 'prop_plan_tarea', id);
      await this.equipos.alternarActivoTarea(x.c, id);
      await this.ctx.audCambio(x, 'prop_plan_tarea', id, antes);
      return { ok: true };
    });
  }

  registrarMantenimiento(u: Usuario, d: RegistrarMantenimientoDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const equipoId = entero(d?.equipoId, 'El equipo') as number;
      await this.ctx.lugarDeEquipo(x, equipoId);
      const descripcion = texto(d?.descripcion, 'La descripción', { max: 1000 });
      const tareaIds: number[] = [
        ...new Set<number>((d?.tareaIds ?? []).map((n: unknown) => entero(n, 'La tarea') as number)),
      ];
      if (!descripcion && !tareaIds.length) mal('Describe el trabajo o marca las tareas hechas');
      for (const t of tareaIds)
        await this.ctx.fila(this.equipos.tareaDeEquipo(x.c, t, equipoId), 'Una tarea no es de este equipo');
      const tipo = d?.tipo === 'correctivo' ? 'correctivo' : 'preventivo';
      const f = fecha(d?.fecha, 'La fecha') as string;
      const insumos = d?.insumos?.length ? lineas(d.insumos, 'los insumos') : [];
      let salidaId: number | null = null;
      if (insumos.length) {
        const depositoId = entero(d?.depositoId, 'El depósito de donde salen los insumos') as number;
        salidaId = await this.inventarioServicio.crearSalida(x, {
          depositoId,
          fecha: f,
          equipoId,
          labor: 'Mantenimiento',
          items: insumos,
        });
      }
      const tallerId = entero(d?.tallerId, 'El taller', true);
      const r = await this.equipos.insertarMantenimiento(
        x.c,
        equipoId,
        f,
        tipo,
        decimal(d?.lectura, 'La lectura', { min: 0 }),
        tallerId,
        descripcion,
        salidaId,
        x.userId,
      );
      for (const t of tareaIds) await this.equipos.insertarTareaDeMantenimiento(x.c, r.rows[0].id, t);
      await this.ctx.audCrear(x, 'prop_mantenimiento', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  registrarCarga(u: Usuario, d: RegistrarCargaDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const equipoId = entero(d?.equipoId, 'El equipo') as number;
      const lugarEquipo = await this.ctx.lugarDeEquipo(x, equipoId);
      const operadorId = await this.operadorDelEquipo(x, d?.operadorId, lugarEquipo, true);
      const depositoId = entero(d?.depositoId, 'El tanque') as number;
      await this.ctx.lugarDeDeposito(x, depositoId);
      const tanque = await this.equipos.depositoEsDeTipo(x.c, depositoId, NOMBRE_TANQUE);
      if (!tanque.rows[0]) mal('Elige un tanque de combustible');
      const itemId = entero(d?.itemId, 'El combustible') as number;
      const litros = decimal(d?.litros, 'Los litros', { mayorQueCero: true }) as number;
      const disp = await this.ctx.stock(x, depositoId, itemId);
      if (litros > disp) mal(`El tanque solo tiene ${disp} L`);
      const lectura = decimal(d?.lectura, 'La lectura', { min: 0 }) as number;
      const actual = await this.ctx.lecturaActual(x, equipoId);
      if (lectura < actual) mal(`La lectura no puede ser menor que la actual (${actual})`);
      const r = await this.equipos.insertarCarga(
        x.c,
        equipoId,
        depositoId,
        itemId,
        fecha(d?.fecha, 'La fecha'),
        litros,
        lectura,
        d?.tanqueLleno !== false,
        operadorId,
        entero(d?.loteId, 'El lote', true),
        texto(d?.labor, 'La labor', { max: 80 }),
        x.userId,
      );
      await this.ctx.audCrear(x, 'prop_carga_combustible', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }
}
