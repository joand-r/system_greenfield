import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { Alcance, PropiedadesEstadoService } from './propiedades.estado';
import { arreglo, decimal, entero, fecha, hoyBolivia, lineas, mal, texto } from './propiedades.util';

type Usuario = { id: number };
type Ctx = Alcance & { c: PoolClient; ip?: string | null };

const LISTAS = ['cat_consumible', 'cat_herramienta', 'clase_equipo', 'tipo_deposito', 'unidad_medida', 'unidad_compra', 'uso_lote', 'cultivo', 'labor', 'motivo_ajuste'];
const NOMBRE_TANQUE = 'Tanque de combustible';
const MOTIVO_INCIDENTE: Record<string, string> = { dano: 'Rotura', perdida: 'Pérdida', robo: 'Robo' };

/**
 * Lógica de Propiedades. Cada operación corre en UNA transacción (con un candado general: se registra de a una),
 * revisa que la propiedad esté dentro del alcance del usuario y deja rastro en la auditoría.
 * El stock no se guarda: sale de la vista `prop_stock`.
 */
@Injectable()
export class PropiedadesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
    private readonly lecturas: PropiedadesEstadoService,
  ) {}

  // ── Utilidades internas ─────────────────────────────────────────────────────────────────────────────
  private async tx<T>(u: Usuario, ip: string | null | undefined, fn: (x: Ctx) => Promise<T>): Promise<T> {
    const alcance = await this.lecturas.alcance(u);
    const c = await this.db.getPool().connect();
    try {
      await c.query('BEGIN');
      await c.query('SELECT pg_advisory_xact_lock(7101)');
      const r = await fn({ ...alcance, c, ip });
      await c.query('COMMIT');
      return r;
    } catch (e: any) {
      await c.query('ROLLBACK').catch(() => undefined);
      if (e?.code === '23505') throw new BadRequestException('Ya existe un registro igual');
      if (e?.code === '23503') throw new BadRequestException('Hay un dato que no existe o que otro registro está usando');
      if (e?.code === '23514') throw new BadRequestException(e.message?.replace(/^.*?: /, '') || 'Hay un dato que no cumple las reglas');
      throw e;
    } finally {
      c.release();
    }
  }

  private async aud(x: Ctx, accion: string, tabla: string, id: number | null, datos?: any, antes?: any) {
    await this.auditoria.registrar(x.c, { usuario_id: x.userId, accion, tabla_afectada: tabla, registro_id: id, datos_nuevos: datos, datos_anteriores: antes, ip_usuario: x.ip ?? null });
  }

  private async fila(x: Ctx, sql: string, params: any[], noExiste: string) {
    const r = await x.c.query(sql, params);
    if (!r.rows[0]) throw new NotFoundException(noExiste);
    return r.rows[0];
  }

  private enAlcance(x: Ctx, lugarId: number) {
    if (!x.lugarIds.includes(lugarId)) throw new ForbiddenException('No tienes acceso a esa propiedad');
  }

  private async lugarDeDeposito(x: Ctx, id: number): Promise<number> {
    const f = await this.fila(x, `SELECT lugar_id::int AS l FROM prop_deposito WHERE id = $1`, [id], 'El depósito no existe');
    this.enAlcance(x, f.l);
    return f.l;
  }

  private async lugarDeEquipo(x: Ctx, id: number): Promise<number> {
    const f = await this.fila(x, `SELECT lugar_id::int AS l FROM prop_equipo WHERE id = $1`, [id], 'El equipo no existe');
    this.enAlcance(x, f.l);
    return f.l;
  }

  private async stock(x: Ctx, depositoId: number, itemId: number): Promise<number> {
    const r = await x.c.query(`SELECT COALESCE(SUM(cantidad), 0)::float8 AS n FROM prop_stock WHERE deposito_id = $1 AND item_id = $2`, [depositoId, itemId]);
    return Math.round(r.rows[0].n * 1000) / 1000;
  }

  private async nombreItem(x: Ctx, id: number): Promise<string> {
    const r = await x.c.query(`SELECT nombre FROM prop_item WHERE id = $1`, [id]);
    return r.rows[0]?.nombre ?? 'un ítem';
  }

  private async valorLista(x: Ctx, id: number | null, lista: string, campo: string): Promise<number | null> {
    if (id == null) return null;
    const r = await x.c.query(`SELECT 1 FROM listas_valores_unicos WHERE id = $1 AND lista = $2`, [id, lista]);
    if (!r.rows[0]) mal(`${campo}: no se encontró`);
    return id;
  }

  private async motivo(x: Ctx, nombre: string): Promise<number> {
    const r = await x.c.query(
      `SELECT id::int AS id FROM listas_valores_unicos WHERE lista = 'motivo_ajuste' AND activo ORDER BY (LOWER(nombre) = LOWER($1)) DESC, id LIMIT 1`,
      [nombre],
    );
    if (!r.rows[0]) return mal('Falta crear un motivo de ajuste en Configuración') as never;
    return r.rows[0].id;
  }

  private async lecturaActual(x: Ctx, equipoId: number): Promise<number> {
    const r = await x.c.query(
      `SELECT GREATEST(
                q.lectura_inicial,
                COALESCE((SELECT MAX(lectura_final) FROM prop_bitacora_equipo WHERE equipo_id = q.id), 0),
                COALESCE((SELECT MAX(lectura) FROM prop_carga_combustible WHERE equipo_id = q.id), 0),
                COALESCE((SELECT MAX(lectura) FROM prop_mantenimiento WHERE equipo_id = q.id), 0))::float8 AS n
         FROM prop_equipo q WHERE q.id = $1`,
      [equipoId],
    );
    return r.rows[0]?.n ?? 0;
  }

  // ── Listas de valores ───────────────────────────────────────────────────────────────────────────────
  crearValor(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const lista = String(d?.lista ?? '');
      if (!LISTAS.includes(lista)) mal('La lista no es válida');
      const nombre = texto(d?.nombre, 'El nombre', { max: 80, requerido: true }) as string;
      const ya = await x.c.query(`SELECT 1 FROM listas_valores_unicos WHERE lista = $1 AND LOWER(nombre) = LOWER($2)`, [lista, nombre]);
      if (ya.rows[0]) mal('Ese valor ya existe en la lista');
      const r = await x.c.query(`INSERT INTO listas_valores_unicos (lista, nombre) VALUES ($1, $2) RETURNING id::int AS id`, [lista, nombre]);
      await this.aud(x, 'CREAR', 'listas_valores_unicos', r.rows[0].id, { lista, nombre });
      return { ok: true, id: r.rows[0].id };
    });
  }

  renombrarValor(u: Usuario, id: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const v = await this.fila(x, `SELECT lista, nombre, sistema FROM listas_valores_unicos WHERE id = $1`, [id], 'El valor no existe');
      if (v.sistema) mal('Es un valor del sistema: no se renombra');
      const nombre = texto(d?.nombre, 'El nombre', { max: 80, requerido: true }) as string;
      const ya = await x.c.query(`SELECT 1 FROM listas_valores_unicos WHERE lista = $1 AND LOWER(nombre) = LOWER($2) AND id <> $3`, [v.lista, nombre, id]);
      if (ya.rows[0]) mal('Ese valor ya existe en la lista');
      await x.c.query(`UPDATE listas_valores_unicos SET nombre = $1 WHERE id = $2`, [nombre, id]);
      await this.aud(x, 'EDITAR', 'listas_valores_unicos', id, { nombre }, { nombre: v.nombre });
      return { ok: true };
    });
  }

  alternarValor(u: Usuario, id: number, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const v = await this.fila(x, `SELECT sistema, activo FROM listas_valores_unicos WHERE id = $1`, [id], 'El valor no existe');
      if (v.sistema) mal('Es un valor del sistema: no se desactiva');
      await x.c.query(`UPDATE listas_valores_unicos SET activo = NOT activo WHERE id = $1`, [id]);
      await this.aud(x, 'EDITAR', 'listas_valores_unicos', id, { activo: !v.activo }, { activo: v.activo });
      return { ok: true };
    });
  }

  guardarPersonalPropiedad(u: Usuario, propiedadId: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      await this.fila(x, `SELECT 1 FROM lugar WHERE id = $1 AND tipo = 'PROPIEDAD'`, [propiedadId], 'La propiedad no existe');
      const ids: number[] = [...new Set<number>(arreglo(d?.personalIds, 'el personal', true).map((n: any) => entero(n, 'La persona') as number))];
      await x.c.query(`DELETE FROM lugar_personal WHERE lugar_id = $1`, [propiedadId]);
      for (const p of ids) await x.c.query(`INSERT INTO lugar_personal (lugar_id, personal_id) VALUES ($1, $2)`, [propiedadId, p]);
      await this.aud(x, 'EDITAR', 'lugar_personal', propiedadId, { personalIds: ids });
      return { ok: true };
    });
  }

  // ── Depósitos e ítems ───────────────────────────────────────────────────────────────────────────────
  guardarDeposito(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const nombre = texto(d?.nombre, 'El nombre del depósito', { max: 80, requerido: true }) as string;
      const tipoId = (await this.valorLista(x, entero(d?.tipoId, 'El tipo'), 'tipo_deposito', 'El tipo')) as number;
      const tipo = await this.fila(x, `SELECT nombre FROM listas_valores_unicos WHERE id = $1`, [tipoId], 'El tipo no existe');
      const capacidad = tipo.nombre === NOMBRE_TANQUE ? (decimal(d?.capacidadL, 'La capacidad del tanque', { mayorQueCero: true }) as number) : null;
      const responsable = entero(d?.responsableId, 'El responsable', true);
      const activo = d?.activo !== false;

      if (d?.id) {
        const id = entero(d.id, 'El depósito') as number;
        await this.lugarDeDeposito(x, id);
        await x.c.query(`UPDATE prop_deposito SET nombre = $1, tipo_id = $2, responsable_id = $3, capacidad_l = $4, activo = $5 WHERE id = $6`, [nombre, tipoId, responsable, capacidad, activo, id]);
        await this.aud(x, 'EDITAR', 'prop_deposito', id, { nombre, tipoId, capacidad, activo });
        return { ok: true, id };
      }
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.enAlcance(x, lugarId);
      const lugar = await this.fila(x, `SELECT COALESCE(inicial, 'X') AS inicial FROM lugar WHERE id = $1`, [lugarId], 'La propiedad no existe');
      const sig = await x.c.query(`SELECT COALESCE(MAX(NULLIF(regexp_replace(codigo, '\\D', '', 'g'), '')::int), 0) + 1 AS n FROM prop_deposito WHERE lugar_id = $1`, [lugarId]);
      const codigo = `DEP-${lugar.inicial}${sig.rows[0].n}`;
      const r = await x.c.query(
        `INSERT INTO prop_deposito (lugar_id, codigo, nombre, tipo_id, responsable_id, capacidad_l, activo) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id::int AS id`,
        [lugarId, codigo, nombre, tipoId, responsable, capacidad, activo],
      );
      await this.aud(x, 'CREAR', 'prop_deposito', r.rows[0].id, { codigo, nombre, tipoId });
      return { ok: true, id: r.rows[0].id };
    });
  }

  guardarItem(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const nombre = texto(d?.nombre, 'El nombre del ítem', { max: 120, requerido: true }) as string;
      const clase = d?.clase === 'herramienta' ? 'herramienta' : d?.clase === 'consumible' ? 'consumible' : (mal('Elige si es consumible o herramienta') as never);
      const categoriaId = (await this.valorLista(x, entero(d?.categoriaId, 'La categoría'), clase === 'consumible' ? 'cat_consumible' : 'cat_herramienta', 'La categoría')) as number;
      const unidadId = (await this.valorLista(x, entero(d?.unidadId, 'La unidad'), 'unidad_medida', 'La unidad')) as number;
      const minimo = decimal(d?.stockMinimo ?? 0, 'El stock mínimo', { min: 0 }) as number;
      const habitual = entero(d?.depositoHabitualId, 'El depósito habitual', true);
      if (habitual) await this.lugarDeDeposito(x, habitual);
      const ubicacion = texto(d?.ubicacion, 'La ubicación', { max: 80 });
      const descripcion = texto(d?.descripcion, 'La descripción', { max: 1000 });
      const foto = texto(d?.fotoUrl, 'La foto', { max: 500 });
      const activo = d?.activo !== false;
      const id0 = d?.id ? (entero(d.id, 'El ítem') as number) : null;

      const dup = await x.c.query(`SELECT 1 FROM prop_item WHERE LOWER(nombre) = LOWER($1) AND ($2::bigint IS NULL OR id <> $2)`, [nombre, id0]);
      if (dup.rows[0]) mal('Ya existe un ítem con ese nombre');

      let id: number;
      if (id0) {
        await this.fila(x, `SELECT 1 FROM prop_item WHERE id = $1`, [id0], 'El ítem no existe');
        id = id0;
        await x.c.query(
          `UPDATE prop_item SET nombre=$1, clase=$2, categoria_id=$3, unidad_id=$4, stock_minimo=$5, deposito_habitual_id=$6, ubicacion=$7, descripcion=$8, foto_url=$9, activo=$10 WHERE id=$11`,
          [nombre, clase, categoriaId, unidadId, minimo, habitual, ubicacion, descripcion, foto, activo, id],
        );
      } else {
        const sig = await x.c.query(`SELECT COALESCE(MAX(NULLIF(regexp_replace(codigo, '\\D', '', 'g'), '')::int), 0) + 1 AS n FROM prop_item`);
        const r = await x.c.query(
          `INSERT INTO prop_item (codigo, nombre, clase, categoria_id, unidad_id, stock_minimo, deposito_habitual_id, ubicacion, descripcion, foto_url, activo)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id::int AS id`,
          [`IT-${String(sig.rows[0].n).padStart(4, '0')}`, nombre, clase, categoriaId, unidadId, minimo, habitual, ubicacion, descripcion, foto, activo],
        );
        id = r.rows[0].id;
      }

      // Envase (solo consumibles) y compatibilidad: se reemplazan por lo que llegó
      await x.c.query(`DELETE FROM prop_item_envase WHERE item_id = $1`, [id]);
      if (clase === 'consumible' && d?.envase) {
        const unidadCompra = (await this.valorLista(x, entero(d.envase.unidadCompraId, 'La unidad de compra'), 'unidad_compra', 'La unidad de compra')) as number;
        const contenido = decimal(d.envase.contenido, 'El contenido del envase', { mayorQueCero: true }) as number;
        await x.c.query(`INSERT INTO prop_item_envase (item_id, unidad_compra_id, contenido, seguir_envases) VALUES ($1,$2,$3,$4)`, [id, unidadCompra, contenido, !!d.envase.seguirEnvases]);
      }
      await x.c.query(`DELETE FROM prop_item_compat_clase WHERE item_id = $1`, [id]);
      await x.c.query(`DELETE FROM prop_item_compat_equipo WHERE item_id = $1`, [id]);
      if (d?.compat) {
        for (const c of new Set<number>((d.compat.claseIds ?? []).map((n: any) => entero(n, 'La clase') as number))) {
          await this.valorLista(x, c, 'clase_equipo', 'La clase');
          await x.c.query(`INSERT INTO prop_item_compat_clase (item_id, clase_id) VALUES ($1, $2)`, [id, c]);
        }
        for (const e of new Set<number>((d.compat.equipoIds ?? []).map((n: any) => entero(n, 'El equipo') as number))) {
          await x.c.query(`INSERT INTO prop_item_compat_equipo (item_id, equipo_id) VALUES ($1, $2)`, [id, e]);
        }
      }
      await this.aud(x, id0 ? 'EDITAR' : 'CREAR', 'prop_item', id, { nombre, clase });
      return { ok: true, id };
    });
  }

  // ── Movimientos de inventario ───────────────────────────────────────────────────────────────────────
  registrarEntrada(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      await this.lugarDeDeposito(x, depositoId);
      const items = lineas(d?.items, 'la entrada');
      const credito = d?.condicion === 'credito';
      const vence = credito ? fecha(d?.vence, 'La fecha de vencimiento', true) : null;
      const proveedor = entero(d?.proveedorId, 'El proveedor', true);
      const r = await x.c.query(
        `INSERT INTO prop_entrada (deposito_id, proveedor_id, fecha, nro_documento, condicion, pagada, vence, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::int AS id`,
        [depositoId, proveedor, fecha(d?.fecha, 'La fecha'), texto(d?.nroDocumento, 'El nro. de documento', { max: 40 }), credito ? 'credito' : 'contado', credito ? !!d?.pagada : true, vence, x.userId],
      );
      const id = r.rows[0].id;
      for (const l of items) {
        // Todos pueden anotar el costo al registrar; quien no tiene el permiso de costos no lo vuelve a ver (estado() se lo oculta)
        const costo = decimal(l.costoUnit ?? 0, 'El costo', { min: 0 }) as number;
        await x.c.query(`INSERT INTO prop_entrada_item (entrada_id, item_id, cantidad, costo_unit) VALUES ($1,$2,$3,$4)`, [id, l.itemId, l.cantidad, costo]);
      }
      await this.aud(x, 'CREAR', 'prop_entrada', id, { depositoId, items: items.length });
      return { ok: true, id };
    });
  }

  marcarEntradaPagada(u: Usuario, id: number, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const e = await this.fila(x, `SELECT deposito_id::int AS d FROM prop_entrada WHERE id = $1`, [id], 'La entrada no existe');
      await this.lugarDeDeposito(x, e.d);
      await x.c.query(`UPDATE prop_entrada SET pagada = TRUE WHERE id = $1`, [id]);
      await this.aud(x, 'EDITAR', 'prop_entrada', id, { pagada: true });
      return { ok: true };
    });
  }

  /** Crea una salida con control de stock (la usan Salidas, Atender solicitud y Mantenimiento) */
  private async crearSalida(x: Ctx, d: any, extra: { pedidoId?: number | null } = {}): Promise<number> {
    const depositoId = entero(d?.depositoId, 'El depósito') as number;
    await this.lugarDeDeposito(x, depositoId);
    const items = lineas(d?.items, 'la salida');
    for (const l of items) {
      const disp = await this.stock(x, depositoId, l.itemId);
      if (l.cantidad > disp) mal(`No hay stock suficiente de ${await this.nombreItem(x, l.itemId)} (disponible: ${disp})`);
    }
    const equipoId = entero(d?.equipoId, 'El equipo', true);
    if (equipoId) await this.lugarDeEquipo(x, equipoId);
    const r = await x.c.query(
      `INSERT INTO prop_salida (deposito_id, fecha, responsable_id, equipo_id, lote_id, labor, pedido_id, registrado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::int AS id`,
      [depositoId, fecha(d?.fecha, 'La fecha'), entero(d?.responsableId, 'El responsable', true), equipoId, entero(d?.loteId, 'El lote', true), texto(d?.labor, 'La labor', { max: 80 }), extra.pedidoId ?? null, x.userId],
    );
    for (const l of items) await x.c.query(`INSERT INTO prop_salida_item (salida_id, item_id, cantidad) VALUES ($1,$2,$3)`, [r.rows[0].id, l.itemId, l.cantidad]);
    await this.aud(x, 'CREAR', 'prop_salida', r.rows[0].id, { depositoId, items: items.length });
    return r.rows[0].id;
  }

  registrarSalida(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => ({ ok: true, id: await this.crearSalida(x, d) }));
  }

  anularSalida(u: Usuario, id: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const s = await this.fila(x, `SELECT deposito_id::int AS d, estado FROM prop_salida WHERE id = $1`, [id], 'La salida no existe');
      await this.lugarDeDeposito(x, s.d);
      if (s.estado === 'anulada') mal('Esa salida ya está anulada');
      const motivo = texto(d?.motivo, 'El motivo de la anulación', { max: 500, requerido: true });
      await x.c.query(`UPDATE prop_salida SET estado = 'anulada', motivo_anulacion = $1 WHERE id = $2`, [motivo, id]);
      await this.aud(x, 'ANULAR', 'prop_salida', id, { motivo });
      return { ok: true };
    });
  }

  devolverItem(u: Usuario, id: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const s = await this.fila(x, `SELECT deposito_id::int AS d, estado FROM prop_salida WHERE id = $1`, [id], 'La salida no existe');
      await this.lugarDeDeposito(x, s.d);
      if (s.estado !== 'emitida') mal('Solo se puede devolver de una salida vigente');
      const itemId = entero(d?.itemId, 'El ítem') as number;
      const cantidad = decimal(d?.cantidad, 'La cantidad', { mayorQueCero: true }) as number;
      const l = await this.fila(x, `SELECT cantidad::float8 AS c, devuelto::float8 AS dv FROM prop_salida_item WHERE salida_id = $1 AND item_id = $2`, [id, itemId], 'Ese ítem no está en la salida');
      const resta = Math.round((l.c - l.dv) * 1000) / 1000;
      if (cantidad > resta) mal(`Solo se puede devolver hasta ${resta}`);
      await x.c.query(`UPDATE prop_salida_item SET devuelto = devuelto + $1 WHERE salida_id = $2 AND item_id = $3`, [cantidad, id, itemId]);
      await this.aud(x, 'DEVOLVER', 'prop_salida', id, { itemId, cantidad });
      return { ok: true };
    });
  }

  registrarTraspaso(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const origen = entero(d?.origenId, 'El origen') as number;
      const destino = entero(d?.destinoId, 'El destino') as number;
      if (origen === destino) mal('El origen y el destino deben ser distintos');
      await this.lugarDeDeposito(x, origen);
      await this.lugarDeDeposito(x, destino);
      const items = lineas(d?.items, 'el traspaso');
      for (const l of items) {
        const disp = await this.stock(x, origen, l.itemId);
        if (l.cantidad > disp) mal(`No hay stock suficiente de ${await this.nombreItem(x, l.itemId)} en el origen (disponible: ${disp})`);
      }
      const r = await x.c.query(
        `INSERT INTO prop_traspaso (origen_id, destino_id, fecha, nota, registrado_por) VALUES ($1,$2,$3,$4,$5) RETURNING id::int AS id`,
        [origen, destino, fecha(d?.fecha, 'La fecha'), texto(d?.nota, 'La nota', { max: 300 }), x.userId],
      );
      for (const l of items) await x.c.query(`INSERT INTO prop_traspaso_item (traspaso_id, item_id, cantidad) VALUES ($1,$2,$3)`, [r.rows[0].id, l.itemId, l.cantidad]);
      await this.aud(x, 'CREAR', 'prop_traspaso', r.rows[0].id, { origen, destino, items: items.length });
      return { ok: true, id: r.rows[0].id };
    });
  }

  private async crearAjuste(x: Ctx, depositoId: number, itemId: number, f: string, cantidad: number, motivoId: number, nota: string | null, conteoId: number | null) {
    const r = await x.c.query(
      `INSERT INTO prop_ajuste (deposito_id, item_id, fecha, cantidad, motivo_id, nota, conteo_id, registrado_por) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::int AS id`,
      [depositoId, itemId, f, cantidad, motivoId, nota, conteoId, x.userId],
    );
    return r.rows[0].id as number;
  }

  registrarAjuste(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      await this.lugarDeDeposito(x, depositoId);
      const itemId = entero(d?.itemId, 'El ítem') as number;
      const cantidad = decimal(d?.cantidad, 'La cantidad') as number;
      if (!cantidad) mal('La cantidad no puede ser cero');
      const motivoId = (await this.valorLista(x, entero(d?.motivoId, 'El motivo'), 'motivo_ajuste', 'El motivo')) as number;
      const disp = await this.stock(x, depositoId, itemId);
      if (disp + cantidad < 0) mal(`El stock quedaría negativo (hay ${disp})`);
      const id = await this.crearAjuste(x, depositoId, itemId, fecha(d?.fecha ?? hoyBolivia(), 'La fecha') as string, cantidad, motivoId, texto(d?.nota, 'La nota', { max: 300 }), null);
      await this.aud(x, 'CREAR', 'prop_ajuste', id, { depositoId, itemId, cantidad });
      return { ok: true, id };
    });
  }

  registrarIncidente(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const itemId = entero(d?.itemId, 'La herramienta') as number;
      const it = await this.fila(x, `SELECT clase FROM prop_item WHERE id = $1`, [itemId], 'El ítem no existe');
      if (it.clase !== 'herramienta') mal('El incidente es solo para herramientas');
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      await this.lugarDeDeposito(x, depositoId);
      const tipo = String(d?.tipo);
      if (!MOTIVO_INCIDENTE[tipo]) mal('Elige el tipo de incidente');
      const descripcion = texto(d?.descripcion, 'La descripción', { max: 300, requerido: true }) as string;
      const cantidad = decimal(d?.cantidad, 'La cantidad afectada', { mayorQueCero: true }) as number;
      const disp = await this.stock(x, depositoId, itemId);
      if (cantidad > disp) mal(`Solo hay ${disp} en ese depósito`);
      const f = fecha(d?.fecha, 'La fecha') as string;
      const ajusteId = await this.crearAjuste(x, depositoId, itemId, f, -cantidad, await this.motivo(x, MOTIVO_INCIDENTE[tipo]), `${MOTIVO_INCIDENTE[tipo]}: ${descripcion}`, null);
      const costo = x.verCostos ? (decimal(d?.costo ?? 0, 'El costo', { min: 0 }) as number) : 0;
      const r = await x.c.query(
        `INSERT INTO prop_incidente (item_id, deposito_id, fecha, tipo, cantidad, costo, descripcion, ajuste_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::int AS id`,
        [itemId, depositoId, f, tipo, cantidad, costo, descripcion, ajusteId],
      );
      await this.aud(x, 'CREAR', 'prop_incidente', r.rows[0].id, { itemId, tipo, cantidad });
      return { ok: true, id: r.rows[0].id };
    });
  }

  // ── Conteos ─────────────────────────────────────────────────────────────────────────────────────────
  abrirConteo(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      await this.lugarDeDeposito(x, depositoId);
      const ya = await x.c.query(`SELECT 1 FROM prop_conteo WHERE deposito_id = $1 AND estado = 'abierta'`, [depositoId]);
      if (ya.rows[0]) mal('Ese depósito ya tiene un conteo abierto');
      const r = await x.c.query(`INSERT INTO prop_conteo (deposito_id, fecha, registrado_por) VALUES ($1, $2, $3) RETURNING id::int AS id`, [depositoId, hoyBolivia(), x.userId]);
      await x.c.query(
        `INSERT INTO prop_conteo_item (conteo_id, item_id, sistema)
         SELECT $1, i.id, COALESCE(s.cantidad, 0)
           FROM prop_item i LEFT JOIN prop_stock s ON s.item_id = i.id AND s.deposito_id = $2
          WHERE i.activo AND (COALESCE(s.cantidad, 0) <> 0 OR i.deposito_habitual_id = $2)`,
        [r.rows[0].id, depositoId],
      );
      await this.aud(x, 'CREAR', 'prop_conteo', r.rows[0].id, { depositoId });
      return { ok: true, id: r.rows[0].id };
    });
  }

  anotarConteo(u: Usuario, id: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const c = await this.fila(x, `SELECT deposito_id::int AS d, estado FROM prop_conteo WHERE id = $1`, [id], 'El conteo no existe');
      await this.lugarDeDeposito(x, c.d);
      if (c.estado !== 'abierta') mal('Ese conteo ya está cerrado');
      const contado = d?.contado === null || d?.contado === undefined || d?.contado === '' ? null : (decimal(d.contado, 'Lo contado', { min: 0 }) as number);
      await x.c.query(`UPDATE prop_conteo_item SET contado = $1 WHERE conteo_id = $2 AND item_id = $3`, [contado, id, entero(d?.itemId, 'El ítem')]);
      return { ok: true };
    });
  }

  cerrarConteo(u: Usuario, id: number, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const c = await this.fila(x, `SELECT deposito_id::int AS d, estado FROM prop_conteo WHERE id = $1`, [id], 'El conteo no existe');
      await this.lugarDeDeposito(x, c.d);
      if (c.estado !== 'abierta') mal('Ese conteo ya está cerrado');
      const ls = (await x.c.query(`SELECT item_id::int AS item, sistema::float8 AS sistema, contado::float8 AS contado FROM prop_conteo_item WHERE conteo_id = $1`, [id])).rows;
      if (ls.some((l: any) => l.contado == null)) mal('Falta anotar lo contado de algunos ítems');
      const motivoId = await this.motivo(x, 'Error de conteo');
      const hoy = hoyBolivia();
      for (const l of ls) {
        const dif = Math.round((l.contado - l.sistema) * 1000) / 1000;
        if (dif !== 0) await this.crearAjuste(x, c.d, l.item, hoy, dif, motivoId, 'Diferencia del conteo', id);
      }
      await x.c.query(`UPDATE prop_conteo SET estado = 'cerrada' WHERE id = $1`, [id]);
      await this.aud(x, 'CERRAR', 'prop_conteo', id, { lineas: ls.length });
      return { ok: true };
    });
  }

  // ── Solicitud de insumos ────────────────────────────────────────────────────────────────────────────
  crearPedido(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.enAlcance(x, lugarId);
      const items = lineas(d?.items, 'la solicitud');
      const solicitante = entero(d?.solicitanteId ?? x.personalId, 'El solicitante') as number;
      const equipoId = entero(d?.equipoId, 'El equipo', true);
      if (equipoId) await this.lugarDeEquipo(x, equipoId);
      const r = await x.c.query(
        `INSERT INTO prop_pedido (lugar_id, solicitante_id, fecha, fecha_necesaria, labor, equipo_id, lote_id, nota, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id::int AS id`,
        [lugarId, solicitante, fecha(d?.fecha ?? hoyBolivia(), 'La fecha'), fecha(d?.fechaNecesaria, 'La fecha en que se necesita'), texto(d?.labor, 'La labor', { max: 80 }), equipoId, entero(d?.loteId, 'El lote', true), texto(d?.nota, 'Las observaciones', { max: 300 }), x.userId],
      );
      for (const l of items) await x.c.query(`INSERT INTO prop_pedido_item (pedido_id, item_id, cantidad, detalle) VALUES ($1,$2,$3,$4)`, [r.rows[0].id, l.itemId, l.cantidad, texto(l.detalle, 'El detalle', { max: 200 })]);
      await this.aud(x, 'CREAR', 'prop_pedido', r.rows[0].id, { lugarId, items: items.length });
      return { ok: true, id: r.rows[0].id };
    });
  }

  resolverPedido(u: Usuario, id: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const p = await this.fila(x, `SELECT lugar_id::int AS l, estado FROM prop_pedido WHERE id = $1`, [id], 'La solicitud no existe');
      this.enAlcance(x, p.l);
      if (p.estado !== 'pendiente') mal('Esa solicitud ya fue resuelta');
      const aprobar = !!d?.aprobar;
      const motivo = aprobar ? null : (texto(d?.motivo, 'El motivo del rechazo', { max: 300, requerido: true }) as string);
      await x.c.query(`UPDATE prop_pedido SET estado = $1, motivo_rechazo = $2 WHERE id = $3`, [aprobar ? 'aprobada' : 'rechazada', motivo, id]);
      await this.aud(x, aprobar ? 'APROBAR' : 'RECHAZAR', 'prop_pedido', id, { motivo });
      return { ok: true };
    });
  }

  cancelarPedido(u: Usuario, id: number, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const p = await this.fila(x, `SELECT lugar_id::int AS l, estado FROM prop_pedido WHERE id = $1`, [id], 'La solicitud no existe');
      this.enAlcance(x, p.l);
      if (!['pendiente', 'aprobada'].includes(p.estado)) mal('Esa solicitud ya no se puede cancelar');
      await x.c.query(`UPDATE prop_pedido SET estado = 'cancelada' WHERE id = $1`, [id]);
      await this.aud(x, 'CANCELAR', 'prop_pedido', id);
      return { ok: true };
    });
  }

  atenderPedido(u: Usuario, id: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const p = await this.fila(x, `SELECT lugar_id::int AS l, estado, solicitante_id::int AS s, equipo_id::int AS e, lote_id::int AS lo, labor FROM prop_pedido WHERE id = $1`, [id], 'La solicitud no existe');
      this.enAlcance(x, p.l);
      if (p.estado !== 'aprobada') mal('Solo se entregan solicitudes aprobadas');
      const depositoId = entero(d?.depositoId, 'El depósito') as number;
      if ((await this.lugarDeDeposito(x, depositoId)) !== p.l) mal('El depósito debe ser de la misma propiedad que la solicitud');
      const items = (await x.c.query(`SELECT item_id::int AS "itemId", cantidad::float8 AS cantidad FROM prop_pedido_item WHERE pedido_id = $1 ORDER BY id`, [id])).rows;
      const salidaId = await this.crearSalida(x, { depositoId, fecha: hoyBolivia(), responsableId: p.s, equipoId: p.e, loteId: p.lo, labor: p.labor, items }, { pedidoId: id });
      await x.c.query(`UPDATE prop_pedido SET estado = 'atendida' WHERE id = $1`, [id]);
      await this.aud(x, 'ATENDER', 'prop_pedido', id, { salidaId });
      return { ok: true, id: salidaId };
    });
  }

  // ── Equipos y hoja de vida ──────────────────────────────────────────────────────────────────────────
  /** Código del equipo: lo escriben ellos al habilitarlo (no es el de Activos). Mayúsculas; único en todo el sistema. */
  private async codigoEquipo(x: Ctx, v: any, exceptoId?: number): Promise<string> {
    const c = (texto(v, 'El código del equipo', { max: 30, requerido: true }) as string).toUpperCase().replace(/\s+/g, ' ');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(c)) mal('El código solo puede tener letras, números y los signos - _ . /');
    const dup = await x.c.query(`SELECT 1 FROM prop_equipo WHERE UPPER(codigo) = $1 AND ($2::bigint IS NULL OR id <> $2)`, [c, exceptoId ?? null]);
    if (dup.rows.length) mal(`Ya existe un equipo con el código ${c}`);
    return c;
  }

  habilitarEquipo(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const activoId = entero(d?.activoId, 'El activo') as number;
      await this.fila(x, `SELECT 1 FROM activo WHERE id = $1 AND tipo_activo IN ('MAQUINARIA', 'VEHICULO')`, [activoId], 'El activo no existe o no es maquinaria ni vehículo');
      const ya = await x.c.query(`SELECT 1 FROM prop_equipo WHERE activo_id = $1`, [activoId]);
      if (ya.rows[0]) mal('Ese activo ya es un equipo');
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.enAlcance(x, lugarId);
      const codigo = await this.codigoEquipo(x, d?.codigo);
      const medidor = d?.tipoMedidor === 'km' ? 'km' : 'horas';
      const r = await x.c.query(
        `INSERT INTO prop_equipo (activo_id, lugar_id, codigo, clase_id, tipo_medidor, lectura_inicial, combustible_item_id, consumo_ref, responsable_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id::int AS id`,
        [
          activoId, lugarId, codigo, await this.valorLista(x, entero(d?.claseId, 'La clase', true), 'clase_equipo', 'La clase'), medidor,
          decimal(d?.lecturaInicial ?? 0, 'La lectura inicial', { min: 0 }), entero(d?.combustibleItemId, 'El combustible', true),
          decimal(d?.consumoRef, 'El consumo de referencia', { mayorQueCero: true, opcional: true }), entero(d?.responsableId, 'El responsable', true),
        ],
      );
      await this.aud(x, 'CREAR', 'prop_equipo', r.rows[0].id, { activoId, lugarId, codigo });
      return { ok: true, id: r.rows[0].id };
    });
  }

  guardarEquipo(u: Usuario, id: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      await this.lugarDeEquipo(x, id);
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.enAlcance(x, lugarId);
      const codigo = d?.codigo != null ? await this.codigoEquipo(x, d.codigo, id) : null;
      await x.c.query(
        `UPDATE prop_equipo SET lugar_id=$1, clase_id=$2, tipo_medidor=$3, lectura_inicial=$4, combustible_item_id=$5, consumo_ref=$6, responsable_id=$7, codigo=COALESCE($9, codigo) WHERE id=$8`,
        [
          lugarId, await this.valorLista(x, entero(d?.claseId, 'La clase', true), 'clase_equipo', 'La clase'), d?.tipoMedidor === 'km' ? 'km' : 'horas',
          decimal(d?.lecturaInicial ?? 0, 'La lectura inicial', { min: 0 }), entero(d?.combustibleItemId, 'El combustible', true),
          decimal(d?.consumoRef, 'El consumo de referencia', { mayorQueCero: true, opcional: true }), entero(d?.responsableId, 'El responsable', true), id, codigo,
        ],
      );
      await this.aud(x, 'EDITAR', 'prop_equipo', id, d);
      return { ok: true };
    });
  }

  cambiarEstadoEquipo(u: Usuario, id: number, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      await this.lugarDeEquipo(x, id);
      const estado = String(d?.estado);
      if (!['operativo', 'mantenimiento', 'fuera_servicio', 'baja'].includes(estado)) mal('El estado no es válido');
      await x.c.query(`UPDATE prop_equipo SET estado = $1 WHERE id = $2`, [estado, id]);
      await this.aud(x, 'EDITAR', 'prop_equipo', id, { estado });
      return { ok: true };
    });
  }

  registrarBitacora(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const equipoId = entero(d?.equipoId, 'El equipo') as number;
      await this.lugarDeEquipo(x, equipoId);
      const li = decimal(d?.lecturaInicial, 'La lectura inicial', { min: 0 }) as number;
      const lf = decimal(d?.lecturaFinal, 'La lectura final', { min: 0 }) as number;
      if (lf < li) mal('La lectura final no puede ser menor que la inicial');
      const r = await x.c.query(
        `INSERT INTO prop_bitacora_equipo (equipo_id, fecha, operador_id, origen, destino, lote_id, labor, lectura_inicial, lectura_final, nota, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id::int AS id`,
        [equipoId, fecha(d?.fecha, 'La fecha'), entero(d?.operadorId, 'El operador', true), texto(d?.origen, 'El origen', { max: 80 }), texto(d?.destino, 'El destino', { max: 80 }), entero(d?.loteId, 'El lote', true), texto(d?.labor, 'La labor', { max: 80 }), li, lf, texto(d?.nota, 'La nota', { max: 300 }), x.userId],
      );
      await this.aud(x, 'CREAR', 'prop_bitacora_equipo', r.rows[0].id, { equipoId });
      return { ok: true, id: r.rows[0].id };
    });
  }

  guardarTarea(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const nombre = texto(d?.nombre, 'El nombre de la tarea', { max: 120, requerido: true }) as string;
      const cadaValor = decimal(d?.cadaValor, 'El intervalo (horas/km)', { mayorQueCero: true, opcional: true });
      const cadaDias = decimal(d?.cadaDias, 'El intervalo en días', { mayorQueCero: true, opcional: true });
      if (cadaValor == null && cadaDias == null) mal('Indica cada cuánto se repite (horas/km o días)');
      const kit = d?.kit?.length ? lineas(d.kit, 'el kit') : [];
      const ultimaFecha = fecha(d?.ultimaFecha, 'La última vez', true);
      const ultimaLectura = decimal(d?.ultimaLectura, 'La última lectura', { min: 0, opcional: true });
      let id: number;
      if (d?.id) {
        id = entero(d.id, 'La tarea') as number;
        const t = await this.fila(x, `SELECT equipo_id::int AS e FROM prop_plan_tarea WHERE id = $1`, [id], 'La tarea no existe');
        await this.lugarDeEquipo(x, t.e);
        await x.c.query(`UPDATE prop_plan_tarea SET nombre=$1, cada_valor=$2, cada_dias=$3, ultima_fecha=$4, ultima_lectura=$5, activo=$6 WHERE id=$7`, [nombre, cadaValor, cadaDias, ultimaFecha, ultimaLectura, d?.activo !== false, id]);
      } else {
        const equipoId = entero(d?.equipoId, 'El equipo') as number;
        await this.lugarDeEquipo(x, equipoId);
        const r = await x.c.query(
          `INSERT INTO prop_plan_tarea (equipo_id, nombre, cada_valor, cada_dias, ultima_fecha, ultima_lectura, activo) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id::int AS id`,
          [equipoId, nombre, cadaValor, cadaDias, ultimaFecha, ultimaLectura, d?.activo !== false],
        );
        id = r.rows[0].id;
      }
      await x.c.query(`DELETE FROM prop_plan_tarea_kit WHERE tarea_id = $1`, [id]);
      for (const l of kit) await x.c.query(`INSERT INTO prop_plan_tarea_kit (tarea_id, item_id, cantidad) VALUES ($1,$2,$3)`, [id, l.itemId, l.cantidad]);
      await this.aud(x, d?.id ? 'EDITAR' : 'CREAR', 'prop_plan_tarea', id, { nombre });
      return { ok: true, id };
    });
  }

  alternarTarea(u: Usuario, id: number, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const t = await this.fila(x, `SELECT equipo_id::int AS e FROM prop_plan_tarea WHERE id = $1`, [id], 'La tarea no existe');
      await this.lugarDeEquipo(x, t.e);
      await x.c.query(`UPDATE prop_plan_tarea SET activo = NOT activo WHERE id = $1`, [id]);
      return { ok: true };
    });
  }

  registrarMantenimiento(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const equipoId = entero(d?.equipoId, 'El equipo') as number;
      await this.lugarDeEquipo(x, equipoId);
      const descripcion = texto(d?.descripcion, 'La descripción', { max: 1000 });
      const tareaIds: number[] = [...new Set<number>((d?.tareaIds ?? []).map((n: any) => entero(n, 'La tarea') as number))];
      if (!descripcion && !tareaIds.length) mal('Describe el trabajo o marca las tareas hechas');
      for (const t of tareaIds) await this.fila(x, `SELECT 1 FROM prop_plan_tarea WHERE id = $1 AND equipo_id = $2`, [t, equipoId], 'Una tarea no es de este equipo');
      const tipo = d?.tipo === 'correctivo' ? 'correctivo' : 'preventivo';
      const f = fecha(d?.fecha, 'La fecha') as string;
      const insumos = d?.insumos?.length ? lineas(d.insumos, 'los insumos') : [];
      let salidaId: number | null = null;
      if (insumos.length) {
        const depositoId = entero(d?.depositoId, 'El depósito de donde salen los insumos') as number;
        salidaId = await this.crearSalida(x, { depositoId, fecha: f, equipoId, labor: 'Mantenimiento', items: insumos });
      }
      const tallerId = entero(d?.tallerId, 'El taller', true);
      const r = await x.c.query(
        `INSERT INTO prop_mantenimiento (equipo_id, fecha, tipo, lectura, taller_id, descripcion, costo_mano_obra, salida_id, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id::int AS id`,
        [equipoId, f, tipo, decimal(d?.lectura, 'La lectura', { min: 0 }), tallerId, descripcion, x.verCostos ? decimal(d?.costoManoObra ?? 0, 'El costo', { min: 0 }) : 0, salidaId, x.userId],
      );
      for (const t of tareaIds) await x.c.query(`INSERT INTO prop_mantenimiento_tarea (mantenimiento_id, tarea_id) VALUES ($1,$2)`, [r.rows[0].id, t]);
      await this.aud(x, 'CREAR', 'prop_mantenimiento', r.rows[0].id, { equipoId, tareas: tareaIds.length, salidaId });
      return { ok: true, id: r.rows[0].id };
    });
  }

  // ── Combustible ─────────────────────────────────────────────────────────────────────────────────────
  registrarCarga(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const equipoId = entero(d?.equipoId, 'El equipo') as number;
      await this.lugarDeEquipo(x, equipoId);
      const depositoId = entero(d?.depositoId, 'El tanque') as number;
      await this.lugarDeDeposito(x, depositoId);
      const tanque = await x.c.query(`SELECT 1 FROM prop_deposito d JOIN listas_valores_unicos t ON t.id = d.tipo_id WHERE d.id = $1 AND t.nombre = $2`, [depositoId, NOMBRE_TANQUE]);
      if (!tanque.rows[0]) mal('Elige un tanque de combustible');
      const itemId = entero(d?.itemId, 'El combustible') as number;
      const litros = decimal(d?.litros, 'Los litros', { mayorQueCero: true }) as number;
      const disp = await this.stock(x, depositoId, itemId);
      if (litros > disp) mal(`El tanque solo tiene ${disp} L`);
      const lectura = decimal(d?.lectura, 'La lectura', { min: 0 }) as number;
      const actual = await this.lecturaActual(x, equipoId);
      if (lectura < actual) mal(`La lectura no puede ser menor que la actual (${actual})`);
      const r = await x.c.query(
        `INSERT INTO prop_carga_combustible (equipo_id, deposito_id, item_id, fecha, litros, lectura, tanque_lleno, operador_id, lote_id, labor, registrado_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id::int AS id`,
        [equipoId, depositoId, itemId, fecha(d?.fecha, 'La fecha'), litros, lectura, d?.tanqueLleno !== false, entero(d?.operadorId, 'El operador', true), entero(d?.loteId, 'El lote', true), texto(d?.labor, 'La labor', { max: 80 }), x.userId],
      );
      await this.aud(x, 'CREAR', 'prop_carga_combustible', r.rows[0].id, { equipoId, litros });
      return { ok: true, id: r.rows[0].id };
    });
  }

  // ── Lotes y campañas ────────────────────────────────────────────────────────────────────────────────
  /** Código de lote: lo escriben ellos (LT-21). Mayúsculas, sin espacios sobrantes; único dentro de la propiedad. */
  private codigoLote(v: any): string {
    const c = (texto(v, 'El código del lote', { max: 30, requerido: true }) as string).toUpperCase().replace(/\s+/g, ' ');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(c)) mal('El código solo puede tener letras, números y los signos - _ . /');
    return c;
  }

  /** Suma de la superficie de los sublotes de un lote madre (opcionalmente sin contar uno) */
  private async superficieSublotes(x: Ctx, madreId: number, exceptoId?: number): Promise<number> {
    const r = await x.c.query(`SELECT COALESCE(SUM(superficie_ha), 0)::float8 AS s FROM lote WHERE padre_id = $1 AND ($2::bigint IS NULL OR id <> $2)`, [madreId, exceptoId ?? null]);
    return r.rows[0].s;
  }

  private verificarSuperficieSublotes(total: number, madre: { codigo: string; superficie: number }) {
    if (total > madre.superficie + 0.005) mal(`Los sublotes suman ${Math.round(total * 100) / 100} ha y el lote ${madre.codigo} tiene ${madre.superficie} ha`);
  }

  guardarLote(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const codigo = this.codigoLote(d?.codigo);
      // El nombre es opcional: si no lo ponen, se usa el código
      const nombre = (texto(d?.nombre, 'El nombre del lote', { max: 80 }) as string | null) ?? codigo;
      const superficie = decimal(d?.superficieHa ?? 0, 'La superficie', { min: 0 }) as number;
      const usoId = await this.valorLista(x, entero(d?.usoId, 'El uso', true), 'uso_lote', 'El uso');
      const activo = d?.activo !== false;
      if (d?.id) {
        const id = entero(d.id, 'El lote') as number;
        const l = await this.fila(x, `SELECT lugar_id::int AS l, padre_id::int AS padre FROM lote WHERE id = $1`, [id], 'El lote no existe');
        this.enAlcance(x, l.l);
        const dup = await x.c.query(`SELECT 1 FROM lote WHERE lugar_id = $1 AND codigo = $2 AND id <> $3`, [l.l, codigo, id]);
        if (dup.rows.length) mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
        if (l.padre) {
          // Sublote: no puede hacer que los hermanos superen la superficie del lote madre
          const m = await this.fila(x, `SELECT codigo, superficie_ha::float8 AS s FROM lote WHERE id = $1`, [l.padre], 'El lote madre no existe');
          this.verificarSuperficieSublotes((await this.superficieSublotes(x, l.padre, id)) + superficie, { codigo: m.codigo, superficie: m.s });
        } else {
          // Lote dividido: no puede quedar con menos superficie que la de sus sublotes
          const hijos = await this.superficieSublotes(x, id);
          if (hijos > 0) this.verificarSuperficieSublotes(hijos, { codigo, superficie });
        }
        await x.c.query(`UPDATE lote SET codigo=$1, nombre=$2, superficie_ha=$3, uso_id=$4, activo=$5 WHERE id=$6`, [codigo, nombre, superficie, usoId, activo, id]);
        await this.aud(x, 'EDITAR', 'lote', id, { codigo, nombre });
        return { ok: true, id };
      }
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.enAlcance(x, lugarId);
      const dup = await x.c.query(`SELECT 1 FROM lote WHERE lugar_id = $1 AND codigo = $2`, [lugarId, codigo]);
      if (dup.rows.length) mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
      const r = await x.c.query(`INSERT INTO lote (lugar_id, codigo, nombre, superficie_ha, uso_id, activo) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id::int AS id`, [lugarId, codigo, nombre, superficie, usoId, activo]);
      await this.aud(x, 'CREAR', 'lote', r.rows[0].id, { codigo, nombre });
      return { ok: true, id: r.rows[0].id };
    });
  }

  /** Divide un lote en sublotes (LT-21 → LT-21-A, LT-21-B...). Se pueden agregar más después, mientras no pasen la superficie del lote. */
  dividirLote(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const madreId = entero(d?.loteId, 'El lote') as number;
      const m = await this.fila(x, `SELECT lugar_id::int AS l, codigo, nombre, superficie_ha::float8 AS s, uso_id::int AS uso, padre_id::int AS padre FROM lote WHERE id = $1`, [madreId], 'El lote no existe');
      this.enAlcance(x, m.l);
      if (m.padre) mal('Un sublote no se puede dividir más');
      const partes = d?.partes;
      if (!Array.isArray(partes) || partes.length < 1 || partes.length > 10) mal('Indica de 1 a 10 sublotes');
      const codigos = new Set<string>();
      let suma = await this.superficieSublotes(x, madreId);
      const nuevos: { codigo: string; sup: number }[] = [];
      for (const q of partes) {
        const codigo = this.codigoLote(q?.codigo);
        if (codigos.has(codigo)) mal(`El código ${codigo} está repetido`);
        codigos.add(codigo);
        const dup = await x.c.query(`SELECT 1 FROM lote WHERE lugar_id = $1 AND codigo = $2`, [m.l, codigo]);
        if (dup.rows.length) mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
        const sup = decimal(q?.superficieHa, `La superficie de ${codigo}`, { mayorQueCero: true }) as number;
        suma += sup;
        nuevos.push({ codigo, sup });
      }
      this.verificarSuperficieSublotes(suma, { codigo: m.codigo, superficie: m.s });
      const ids: number[] = [];
      for (const n of nuevos) {
        const r = await x.c.query(
          `INSERT INTO lote (lugar_id, codigo, nombre, superficie_ha, uso_id, padre_id) VALUES ($1,$2,$2,$3,$4,$5) RETURNING id::int AS id`,
          [m.l, n.codigo, n.sup, m.uso, madreId],
        );
        ids.push(r.rows[0].id);
        // Lo que el lote madre tenía sembrado en la campaña abierta pasa a cada sublote (después se puede cambiar por sublote)
        await x.c.query(
          `INSERT INTO lote_campana (lote_id, campana_id, cultivo_id, siembra, cosecha)
           SELECT $1, lc.campana_id, lc.cultivo_id, lc.siembra, lc.cosecha FROM lote_campana lc JOIN campana c ON c.id = lc.campana_id
            WHERE lc.lote_id = $2 AND c.estado = 'abierta' ON CONFLICT (lote_id, campana_id) DO NOTHING`,
          [r.rows[0].id, madreId],
        );
      }
      await this.aud(x, 'DIVIDIR', 'lote', madreId, { codigo: m.codigo, sublotes: nuevos.map((n) => n.codigo) });
      return { ok: true, id: madreId, ids };
    });
  }

  guardarCampana(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const nombre = texto(d?.nombre, 'El nombre de la campaña', { max: 80, requerido: true }) as string;
      const tipo = ['verano', 'invierno', 'otra'].includes(d?.tipo) ? d.tipo : 'otra';
      const inicio = fecha(d?.inicio, 'La fecha de inicio') as string;
      const fin = fecha(d?.fin, 'La fecha de fin', true);
      if (fin && fin < inicio) mal('El fin no puede ser antes del inicio');
      const dup = await x.c.query(`SELECT 1 FROM campana WHERE lower(nombre) = lower($1)`, [nombre]);
      if (dup.rowCount) mal(`Ya existe la campaña ${nombre}`);
      const r = await x.c.query(`INSERT INTO campana (nombre, tipo, inicio, fin) VALUES ($1,$2,$3,$4) RETURNING id::int AS id`, [nombre, tipo, inicio, fin]);
      await this.aud(x, 'CREAR', 'campana', r.rows[0].id, { nombre });
      return { ok: true, id: r.rows[0].id };
    });
  }

  cerrarCampana(u: Usuario, id: number, ip?: string) {
    return this.tx(u, ip, async (x) => {
      await this.fila(x, `SELECT 1 FROM campana WHERE id = $1`, [id], 'La campaña no existe');
      await x.c.query(`UPDATE campana SET estado = 'cerrada', fin = COALESCE(fin, $1) WHERE id = $2`, [hoyBolivia(), id]);
      await this.aud(x, 'CERRAR', 'campana', id);
      return { ok: true };
    });
  }

  guardarLoteCampana(u: Usuario, d: any, ip?: string) {
    return this.tx(u, ip, async (x) => {
      const loteId = entero(d?.loteId, 'El lote') as number;
      const l = await this.fila(x, `SELECT lugar_id::int AS l FROM lote WHERE id = $1`, [loteId], 'El lote no existe');
      this.enAlcance(x, l.l);
      const hijos = await x.c.query(`SELECT 1 FROM lote WHERE padre_id = $1 LIMIT 1`, [loteId]);
      if (hijos.rows.length) mal('Este lote está dividido: asigna el cultivo a cada sublote');
      const campanaId = entero(d?.campanaId, 'La campaña') as number;
      const cultivoId = (await this.valorLista(x, entero(d?.cultivoId, 'El cultivo'), 'cultivo', 'El cultivo')) as number;
      const siembra = fecha(d?.siembra, 'La siembra', true);
      const cosecha = fecha(d?.cosecha, 'La cosecha', true);
      if (siembra && cosecha && cosecha < siembra) mal('La cosecha no puede ser antes de la siembra');
      // Un lote tiene un solo cultivo por campaña: si ya estaba, se cambia
      const r = await x.c.query(
        `INSERT INTO lote_campana (lote_id, campana_id, cultivo_id, siembra, cosecha) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (lote_id, campana_id) DO UPDATE SET cultivo_id = EXCLUDED.cultivo_id, siembra = EXCLUDED.siembra, cosecha = EXCLUDED.cosecha
         RETURNING id::int AS id`,
        [loteId, campanaId, cultivoId, siembra, cosecha],
      );
      await this.aud(x, 'GUARDAR', 'lote_campana', r.rows[0].id, { loteId, campanaId, cultivoId });
      return { ok: true, id: r.rows[0].id };
    });
  }
}
