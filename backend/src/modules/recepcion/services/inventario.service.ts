import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { decimal, entero, fecha, hoyBolivia, lineas, mal, texto } from '../../propiedades/domain/validadores';
import { esFechaIso, restarDias } from '../domain/fechas';
import { DatosItem, LineaMovimiento, RecInventarioRepository } from '../repositories/inventario.repository';
import type { AnularMovimientoDto, CrearEntradaDto, CrearSalidaDto, GuardarItemDto } from '../dto/inventario.dto';

type Usuario = { id: number };

const UNIDADES_BASE = ['unidad', 'caja', 'paquete', 'resma', 'rollo', 'frasco', 'bolsa', 'litro', 'par'];
const CANDADO_INVENTARIO = 7201;

export interface FiltroMovimientos {
  desde?: string;
  hasta?: string;
  q?: string;
  estado?: string;
  pagina?: number;
  porPagina?: number;
}

@Injectable()
export class RecInventarioService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
    private readonly repo: RecInventarioRepository,
  ) {}

  items() {
    return this.repo.items();
  }

  async opciones() {
    const [items, contactos, personal, cat, uni] = await Promise.all([
      this.repo.itemsActivos(),
      this.repo.contactosActivos(),
      this.repo.personalActivo(),
      this.repo.categorias(),
      this.repo.unidadesUsadas(),
    ]);
    const usadas: string[] = uni.map((x) => x.unidad);
    return {
      items,
      contactos,
      personal,
      categorias: cat.map((x) => x.categoria),
      unidades: [...usadas, ...UNIDADES_BASE.filter((x) => !usadas.includes(x))],
    };
  }

  entradas(f: FiltroMovimientos) {
    return this.movimientos('entrada', f);
  }

  salidas(f: FiltroMovimientos) {
    return this.movimientos('salida', f);
  }

  private async movimientos(tipo: 'entrada' | 'salida', f: FiltroMovimientos) {
    const hasta = esFechaIso(f.hasta) ? f.hasta : hoyBolivia();
    const desde = esFechaIso(f.desde) ? f.desde : restarDias(hasta, 29);
    const porPagina = Math.min(Math.max(Math.floor(f.porPagina ?? 25), 1), 100);
    const pagina = Math.max(Math.floor(f.pagina ?? 1), 1);
    const { cuenta, filas } = await this.repo.movimientos(tipo, {
      desde,
      hasta,
      q: f.q,
      estado: f.estado,
      porPagina,
      pagina,
    });
    return { desde, hasta, pagina, porPagina, ...cuenta, filas };
  }

  async guardarItem(u: Usuario, d: GuardarItemDto, ip?: string | null) {
    const v: DatosItem = {
      nombre: texto(d?.nombre, 'El nombre', { max: 120, requerido: true }) as string,
      categoria: texto(d?.categoria, 'La categoría', { max: 60 }),
      unidad: texto(d?.unidad, 'La unidad', { max: 20 }) ?? 'unidad',
      stockMinimo: decimal(d?.stockMinimo ?? 0, 'El stock mínimo', { min: 0 }) as number,
    };
    try {
      if (d?.id == null) {
        const id = await this.repo.insertarItem(v, u.id);
        await this.auditoria.registrar(this.db, {
          usuario_id: u.id,
          accion: 'CREAR',
          tabla_afectada: 'rec_item',
          registro_id: id,
          datos_nuevos: v,
          ip_usuario: ip ?? null,
          detalle: `Registró el ítem ${v.nombre}`,
        });
        return { id };
      }
      const antes = await this.item(Number(d.id));
      await this.repo.actualizarItem(antes.id, v);
      const viejo: Record<string, unknown> = {};
      const nuevo: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v))
        if ((antes[k] ?? null) !== val) {
          viejo[k] = antes[k] ?? null;
          nuevo[k] = val;
        }
      if (Object.keys(nuevo).length)
        await this.auditoria.registrar(this.db, {
          usuario_id: u.id,
          accion: 'EDITAR',
          tabla_afectada: 'rec_item',
          registro_id: antes.id,
          datos_anteriores: viejo,
          datos_nuevos: nuevo,
          ip_usuario: ip ?? null,
          detalle: `Editó el ítem ${v.nombre}`,
        });
      return { id: antes.id };
    } catch (e) {
      if ((e as { code?: string })?.code === '23505') throw new BadRequestException('Ya existe un ítem con ese nombre');
      throw e;
    }
  }

  async alternarItem(u: Usuario, id: number, ip?: string | null) {
    const it = await this.item(id);
    const activo = !it.activo;
    await this.repo.cambiarActivoItem(id, activo);
    await this.auditoria.registrar(this.db, {
      usuario_id: u.id,
      accion: 'EDITAR',
      tabla_afectada: 'rec_item',
      registro_id: id,
      datos_anteriores: { activo: it.activo },
      datos_nuevos: { activo },
      ip_usuario: ip ?? null,
      detalle: `${activo ? 'Activó' : 'Desactivó'} el ítem ${it.nombre}`,
    });
    return { id };
  }

  async crearEntrada(u: Usuario, d: CrearEntradaDto, ip?: string | null) {
    const dia = this.dia(d?.fecha);
    const items = lineas(d?.lineas, 'la entrada');
    const contactoId = entero(d?.contactoId, 'El proveedor', true);
    const referencia = texto(d?.referencia, 'La referencia', { max: 80 });
    const nota = texto(d?.nota, 'La nota', { max: 500 });
    return this.tx(async (c) => {
      if (contactoId && !(await this.repo.existe(c, 'rec_contacto', contactoId)))
        throw new BadRequestException('El proveedor no existe');
      await this.itemsActivos(
        c,
        items.map((l) => l.itemId),
      );
      const { id, numero } = await this.repo.insertarEntrada(c, dia, contactoId, referencia, nota, u.id);
      for (const l of items) await this.repo.insertarLineaEntrada(c, id, l);
      await this.auditoria.registrar(c, {
        usuario_id: u.id,
        accion: 'CREAR',
        tabla_afectada: 'rec_entrada',
        registro_id: id,
        datos_nuevos: { fecha: dia, contactoId, referencia, items: items.length },
        ip_usuario: ip ?? null,
        detalle: `Registró la entrada ${numero}`,
      });
      return { id };
    });
  }

  async crearSalida(u: Usuario, d: CrearSalidaDto, ip?: string | null) {
    const dia = this.dia(d?.fecha);
    const items = lineas(d?.lineas, 'la salida');
    const personalId = entero(d?.personalId, 'La persona que recibe') as number;
    const motivo = texto(d?.motivo, 'El motivo', { max: 200 });
    return this.tx(async (c) => {
      const p = await this.repo.personalExiste(c, personalId);
      if (!p) mal('La persona no existe');
      if (p?.estado !== 'ACTIVO') mal('La persona no está activa');
      await this.itemsActivos(
        c,
        items.map((l) => l.itemId),
      );
      await this.hayStock(c, items);
      const { id, numero } = await this.repo.insertarSalida(c, dia, personalId, motivo, u.id);
      for (const l of items) await this.repo.insertarLineaSalida(c, id, l);
      await this.auditoria.registrar(c, {
        usuario_id: u.id,
        accion: 'CREAR',
        tabla_afectada: 'rec_salida',
        registro_id: id,
        datos_nuevos: { fecha: dia, personalId, motivo, items: items.length },
        ip_usuario: ip ?? null,
        detalle: `Registró la salida ${numero}`,
      });
      return { id };
    });
  }

  async anularEntrada(u: Usuario, id: number, d: AnularMovimientoDto, ip?: string | null) {
    const m = texto(d?.motivo, 'El motivo', { max: 300, requerido: true }) as string;
    return this.tx(async (c) => {
      const e = await this.repo.bloquearEntrada(c, id);
      if (!e) throw new NotFoundException('La entrada no existe');
      if (e.anulada) mal('La entrada ya está anulada');
      const falta = await this.repo.itemSinStockParaAnular(c, id);
      if (falta) mal(`No se puede anular: ya salió parte de «${falta}»`);
      await this.repo.anularEntrada(c, id, m, u.id);
      await this.auditoria.registrar(c, {
        usuario_id: u.id,
        accion: 'ANULAR',
        tabla_afectada: 'rec_entrada',
        registro_id: id,
        datos_anteriores: { anulada: false },
        datos_nuevos: { anulada: true, motivo: m },
        ip_usuario: ip ?? null,
        detalle: `Anuló la entrada ${e.numero}`,
      });
      return { id };
    });
  }

  async anularSalida(u: Usuario, id: number, d: AnularMovimientoDto, ip?: string | null) {
    const m = texto(d?.motivo, 'El motivo', { max: 300, requerido: true }) as string;
    return this.tx(async (c) => {
      const s = await this.repo.bloquearSalida(c, id);
      if (!s) throw new NotFoundException('La salida no existe');
      if (s.anulada) mal('La salida ya está anulada');
      await this.repo.anularSalida(c, id, m, u.id);
      await this.auditoria.registrar(c, {
        usuario_id: u.id,
        accion: 'ANULAR',
        tabla_afectada: 'rec_salida',
        registro_id: id,
        datos_anteriores: { anulada: false },
        datos_nuevos: { anulada: true, motivo: m },
        ip_usuario: ip ?? null,
        detalle: `Anuló la salida ${s.numero}`,
      });
      return { id };
    });
  }

  private async tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
    try {
      return await this.db.transaccion(fn, CANDADO_INVENTARIO);
    } catch (e) {
      if ((e as { code?: string })?.code === '23503')
        throw new BadRequestException('Hay un dato que no existe o que otro registro está usando');
      throw e;
    }
  }

  private dia(v: unknown): string {
    const dia = fecha(v ?? hoyBolivia(), 'La fecha') as string;
    if (dia > hoyBolivia()) mal('La fecha no puede ser futura');
    return dia;
  }

  private async itemsActivos(c: PoolClient, ids: number[]) {
    const filas = await this.repo.itemsPorId(c, ids);
    if (filas.length !== ids.length) mal('Hay un ítem que no existe');
    const off = filas.find((x) => !x.activo);
    if (off) mal(`El ítem «${off.nombre}» está desactivado`);
  }

  private async hayStock(c: PoolClient, items: LineaMovimiento[]) {
    const filas = await this.repo.stockDe(
      c,
      items.map((l) => l.itemId),
    );
    for (const l of items) {
      const s = filas.find((x) => x.id === l.itemId);
      if (!s || s.stock < l.cantidad)
        mal(`No alcanza «${s?.nombre ?? 'el ítem'}»: hay ${s?.stock ?? 0} ${s?.unidad ?? ''}`.trim());
    }
  }

  private async item(id: number) {
    const it = await this.repo.buscarItem(id);
    if (!it) throw new NotFoundException('El ítem no existe');
    return it;
  }
}
