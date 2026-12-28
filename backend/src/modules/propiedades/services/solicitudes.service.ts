import { Injectable, ForbiddenException } from '@nestjs/common';
import { decimal, entero, hoyBolivia, mal, texto } from '../domain/validadores';
import { PropiedadesContexto, Ctx, Usuario } from './contexto.service';
import { EquiposRepository } from '../repositories/equipos.repository';
import { SolicitudesRepository } from '../repositories/solicitudes.repository';
import type { CrearSolicitudDto, ReenviarSolicitudDto, ResolverSolicitudDto } from '../dto/solicitudes.dto';

@Injectable()
export class SolicitudesService {
  constructor(
    private readonly ctx: PropiedadesContexto,
    private readonly equipos: EquiposRepository,
    private readonly solicitudes: SolicitudesRepository,
  ) {}

  private async eventoSolicitud(x: Ctx, id: number, estado: string, nota: string | null = null) {
    await this.solicitudes.insertarEvento(x.c, id, estado, x.userId, nota);
  }

  crearSolicitud(u: Usuario, d: CrearSolicitudDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const equipoId = entero(d?.equipoId, 'El equipo') as number;
      const lugarId = await this.ctx.lugarDeEquipo(x, equipoId);
      const eq = await this.ctx.fila(this.equipos.estadoDeEquipo(x.c, equipoId), 'El equipo no existe');
      if (eq.estado === 'baja') mal('El equipo está dado de baja');
      const tipo = d?.tipo === 'correctivo' ? 'correctivo' : 'preventivo';
      const urgencia = d?.urgencia === 'urgente' ? 'urgente' : 'normal';
      const descripcion = texto(d?.descripcion, 'La descripción', { max: 1000, requerido: true }) as string;
      const tareaIds: number[] = [
        ...new Set<number>((d?.tareaIds ?? []).map((n: unknown) => entero(n, 'La tarea') as number)),
      ];
      for (const t of tareaIds) {
        const tarea = await this.ctx.fila(
          this.equipos.nombreDeTareaActiva(x.c, t, equipoId),
          'Una tarea no es de este equipo',
        );
        const abierta = await this.solicitudes.numeroDeSolicitudAbiertaDeTarea(x.c, t);
        if (abierta.rows[0])
          mal(`La tarea "${tarea.nombre}" ya tiene una solicitud abierta (${abierta.rows[0].numero})`);
      }
      const tallerId = entero(d?.tallerId, 'El taller', true);
      if (tallerId != null) await this.ctx.fila(this.solicitudes.tallerExiste(x.c, tallerId), 'El taller no existe');
      const lectura =
        decimal(d?.lectura, 'La lectura', { min: 0, opcional: true }) ?? (await this.ctx.lecturaActual(x, equipoId));
      const monto = decimal(d?.montoEstimado, 'El monto estimado', { min: 0, opcional: true }) ?? 0;
      const r = await this.solicitudes.insertarSolicitud(
        x.c,
        equipoId,
        lugarId,
        x.userId,
        hoyBolivia(),
        tipo,
        urgencia,
        lectura,
        descripcion,
        tallerId,
        monto,
      );
      const id: number = r.rows[0].id;
      for (const t of tareaIds) await this.solicitudes.insertarTareaDeSolicitud(x.c, id, t);
      await this.eventoSolicitud(x, id, 'enviada');
      await this.ctx.audCrear(x, 'prop_solicitud_mant', id);
      return { ok: true, id };
    });
  }

  cancelarSolicitud(u: Usuario, id: number, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const s = await this.ctx.fila(this.solicitudes.datosParaCancelar(x.c, id), 'La solicitud no existe');
      this.ctx.enAlcance(x, s.l);
      if (s.s !== x.userId) throw new ForbiddenException('Solo quien hizo la solicitud puede cancelarla');
      if (!['enviada', 'observada'].includes(s.estado)) mal('Solo se puede cancelar una solicitud enviada u observada');
      const antes = await this.ctx.foto(x, 'prop_solicitud_mant', id);
      await this.solicitudes.cancelar(x.c, id);
      await this.eventoSolicitud(x, id, 'cancelada');
      await this.ctx.audCambio(x, 'prop_solicitud_mant', id, antes, 'CANCELAR');
      return { ok: true };
    });
  }

  reenviarSolicitud(u: Usuario, id: number, d: ReenviarSolicitudDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const s = await this.ctx.fila(this.solicitudes.datosParaCancelar(x.c, id), 'La solicitud no existe');
      this.ctx.enAlcance(x, s.l);
      if (s.s !== x.userId) throw new ForbiddenException('Solo quien hizo la solicitud puede reenviarla');
      if (s.estado !== 'observada') mal('Solo se puede reenviar una solicitud observada');
      const nota = texto(d?.nota, 'La respuesta', { max: 500 });
      const antes = await this.ctx.foto(x, 'prop_solicitud_mant', id);
      await this.solicitudes.reenviar(x.c, id);
      await this.eventoSolicitud(x, id, 'enviada', nota);
      await this.ctx.audCambio(x, 'prop_solicitud_mant', id, antes, 'REENVIAR');
      return { ok: true };
    });
  }

  resolverSolicitud(u: Usuario, id: number, d: ResolverSolicitudDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const accion = d?.accion ?? '';
      if (!['aprobar', 'observar', 'rechazar'].includes(accion)) mal('Elige si se aprueba, se observa o se rechaza');
      const s = await this.ctx.fila(this.solicitudes.datosParaResolver(x.c, id), 'La solicitud no existe');
      if (s.s === x.userId) throw new ForbiddenException('No puedes resolver tu propia solicitud');
      if (s.estado !== 'enviada') mal('La solicitud ya no está pendiente de revisión');
      const motivo = texto(d?.motivo, accion === 'observar' ? 'La observación' : 'El motivo', {
        max: 500,
        requerido: accion !== 'aprobar',
      });
      const antes = await this.ctx.foto(x, 'prop_solicitud_mant', id);
      const nuevo = accion === 'aprobar' ? 'aprobada' : accion === 'observar' ? 'observada' : 'rechazada';
      const aprobado =
        accion === 'aprobar'
          ? (decimal(d?.montoAprobado, 'El monto aprobado', { min: 0, opcional: true }) ?? s.monto)
          : null;
      await this.solicitudes.resolver(x.c, nuevo, aprobado, motivo, x.userId, id);
      await this.eventoSolicitud(x, id, nuevo, motivo);
      await this.ctx.audCambio(x, 'prop_solicitud_mant', id, antes, accion.toUpperCase());
      return { ok: true };
    });
  }
}
