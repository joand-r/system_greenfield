import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient, QueryResult } from 'pg';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { Alcance } from '../domain/alcance';
import { fraseAuditoria } from '../domain/rastro';
import { mal } from '../domain/validadores';
import { EstadoService } from './estado.service';
import { RastroRepository } from '../repositories/rastro.repository';
import { InventarioRepository } from '../repositories/inventario.repository';
import { EquiposRepository } from '../repositories/equipos.repository';
import { ListasRepository } from '../repositories/listas.repository';

export type Usuario = { id: number };
export type Ctx = Alcance & { c: PoolClient; ip?: string | null };
type Datos = Record<string, unknown>;

@Injectable()
export class PropiedadesContexto {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
    private readonly estado: EstadoService,
    private readonly rastro: RastroRepository,
    private readonly inventario: InventarioRepository,
    private readonly equipos: EquiposRepository,
    private readonly listas: ListasRepository,
  ) {}

  async tx<T>(u: Usuario, ip: string | null | undefined, fn: (x: Ctx) => Promise<T>): Promise<T> {
    const alcance = await this.estado.alcance(u);
    const c = await this.db.getPool().connect();
    try {
      await c.query('BEGIN');
      await c.query('SELECT pg_advisory_xact_lock(7101)');
      const r = await fn({ ...alcance, c, ip });
      await c.query('COMMIT');
      return r;
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      const err = e as { code?: string; message?: string };
      if (err?.code === '23505') throw new BadRequestException('Ya existe un registro igual');
      if (err?.code === '23503')
        throw new BadRequestException('Hay un dato que no existe o que otro registro está usando');
      if (err?.code === '23514')
        throw new BadRequestException(err.message?.replace(/^.*?: /, '') || 'Hay un dato que no cumple las reglas');
      throw e;
    } finally {
      c.release();
    }
  }

  async aud(x: Ctx, accion: string, tabla: string, id: number | null, datos?: Datos, antes?: Datos | null) {
    const contexto = id != null ? await this.rastro.contexto(x.c, tabla, id) : null;
    await this.auditoria.registrar(x.c, {
      usuario_id: x.userId,
      accion,
      tabla_afectada: tabla,
      registro_id: id,
      datos_nuevos: datos,
      datos_anteriores: antes,
      ip_usuario: x.ip ?? null,
      lugar_id: contexto?.lugar_id ?? null,
      detalle: fraseAuditoria(accion, tabla, contexto?.ref ?? null, datos),
    });
  }

  async foto(x: Ctx, tabla: string, id: number | null): Promise<Datos | null> {
    if (id == null) return null;
    return this.rastro.foto(x.c, tabla, id);
  }

  async audCrear(x: Ctx, tabla: string, id: number) {
    await this.aud(x, 'CREAR', tabla, id, (await this.foto(x, tabla, id)) ?? undefined);
  }

  async audCambio(x: Ctx, tabla: string, id: number, antes: Datos | null, accion = 'EDITAR') {
    const despues = (await this.foto(x, tabla, id)) ?? {};
    const viejo: Datos = {};
    const nuevo: Datos = {};
    for (const k of Object.keys(despues)) {
      if (JSON.stringify(antes?.[k] ?? null) !== JSON.stringify(despues[k] ?? null)) {
        viejo[k] = antes?.[k] ?? null;
        nuevo[k] = despues[k];
      }
    }
    if (!Object.keys(nuevo).length) return;
    await this.aud(x, accion, tabla, id, nuevo, viejo);
  }

  async fila(consulta: Promise<QueryResult>, noExiste: string) {
    const r = await consulta;
    if (!r.rows[0]) throw new NotFoundException(noExiste);
    return r.rows[0];
  }

  enAlcance(x: Ctx, lugarId: number) {
    if (!x.lugarIds.includes(lugarId)) throw new ForbiddenException('No tienes acceso a esa propiedad');
  }

  async lugarDeDeposito(x: Ctx, id: number): Promise<number> {
    const f = await this.fila(this.inventario.lugarDeDeposito(x.c, id), 'El depósito no existe');
    this.enAlcance(x, f.l);
    return f.l;
  }

  async lugarDeEquipo(x: Ctx, id: number): Promise<number> {
    const f = await this.fila(this.equipos.lugarDeEquipo(x.c, id), 'El equipo no existe');
    this.enAlcance(x, f.l);
    return f.l;
  }

  async stock(x: Ctx, depositoId: number, itemId: number): Promise<number> {
    const r = await this.inventario.stockDe(x.c, depositoId, itemId);
    return Math.round(r.rows[0].n * 1000) / 1000;
  }

  async nombreItem(x: Ctx, id: number): Promise<string> {
    const r = await this.inventario.nombreDeItem(x.c, id);
    return r.rows[0]?.nombre ?? 'un ítem';
  }

  async valorLista(x: Ctx, id: number | null, lista: string, campo: string): Promise<number | null> {
    if (id == null) return null;
    const r = await this.listas.existeEnLista(x.c, id, lista);
    if (!r.rows[0]) mal(`${campo}: no se encontró`);
    return id;
  }

  async motivo(x: Ctx, nombre: string): Promise<number> {
    const r = await this.listas.motivoDeAjuste(x.c, nombre);
    if (!r.rows[0]) return mal('Falta crear un motivo de ajuste en Configuración') as never;
    return r.rows[0].id;
  }

  async lecturaActual(x: Ctx, equipoId: number): Promise<number> {
    const r = await this.equipos.lecturaActual(x.c, equipoId);
    return r.rows[0]?.n ?? 0;
  }
}
