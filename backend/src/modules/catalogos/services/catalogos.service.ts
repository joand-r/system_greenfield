import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { CampoDef, CatalogoDef, catalogoPorClave } from '../catalogos.config';

/** Catálogos genéricos: lista, crea, edita y borra según la descripción de catalogos.config.ts */
@Injectable()
export class CatalogosService {
  constructor(private readonly db: DatabaseService) {}

  private async tieneAcceso(usuarioId: number, permiso: string): Promise<boolean> {
    const r = await this.db.query('SELECT fn_tiene_acceso($1, $2) AS ok', [usuarioId, permiso]);
    return !!r.rows[0]?.ok;
  }

  private async def(clave: string, usuarioId: number): Promise<CatalogoDef> {
    const d = catalogoPorClave(clave);
    if (!d) throw new NotFoundException('Ese catálogo no existe');
    if (!(await this.tieneAcceso(usuarioId, d.permiso))) throw new ForbiddenException('No tienes permiso para este catálogo');
    return d;
  }

  /** La descripción que usa la pantalla, con las opciones de los campos que apuntan a otra tabla */
  async definicion(clave: string, usuarioId: number) {
    const d = await this.def(clave, usuarioId);
    const campos = [];
    for (const c of d.campos) {
      const base: any = { valores: c.valores, campo: c.campo, etiqueta: c.etiqueta, tipo: c.tipo, requerido: !!c.requerido, max: c.max, decimales: c.decimales, min: c.min, maxValor: c.maxValor, ayuda: c.ayuda, soloFormulario: !!c.soloFormulario };
      if (c.tipo === 'ref' && c.ref) base.opciones = (await this.db.query(c.ref)).rows.map((r) => ({ id: Number(r.id), nombre: r.nombre }));
      campos.push(base);
    }
    for (const x of d.extras ?? []) campos.push({ campo: x.campo, etiqueta: x.etiqueta, tipo: 'texto', requerido: false, soloFormulario: false, soloLectura: true });
    return {
      clave: d.clave,
      titulo: d.titulo,
      singular: d.singular,
      descripcion: d.descripcion,
      campos,
      hijo: d.hijo ?? null,
      padre: d.padre ?? null,
      tieneEstado: d.campos.some((c) => c.tipo === 'estado'),
      femenino: !!d.femenino,
    };
  }

  private select(d: CatalogoDef) {
    const cols = d.campos.map((c) => `t.${c.campo}`);
    const refs = d.campos.filter((c) => c.tipo === 'ref' && c.ref).map((c) => `(SELECT r.nombre FROM (${c.ref}) r WHERE r.id = t.${c.campo}) AS ${c.campo}__nombre`);
    const extras = (d.extras ?? []).map((x) => `(${x.sql}) AS ${x.campo}`);
    const hijos = d.hijo ? [`(SELECT COUNT(*)::int FROM ${catalogoPorClave(d.hijo)!.tabla} h WHERE h.${catalogoPorClave(d.hijo)!.padre!.fk} = t.id) AS n_hijos`] : [];
    return `SELECT t.id, ${[...cols, ...refs, ...extras, ...hijos].join(', ')} FROM ${d.tabla} t`;
  }

  async listar(clave: string, usuarioId: number, padreId?: number) {
    const d = await this.def(clave, usuarioId);
    const params: any[] = [];
    let where = '';
    if (d.padre && padreId) {
      params.push(padreId);
      where = ` WHERE t.${d.padre.fk} = $1`;
    }
    const r = await this.db.query(`${this.select(d)}${where} ORDER BY ${d.orden.split(',').map((o) => `t.${o.trim()}`).join(', ')}`, params);
    return r.rows;
  }

  /** Valida un campo y lo deja listo para guardar */
  private valor(c: CampoDef, bruto: any): any {
    const vacio = bruto === undefined || bruto === null || (typeof bruto === 'string' && bruto.trim() === '');
    if (vacio) {
      if (c.requerido) throw new BadRequestException(`${c.etiqueta}: es obligatorio`);
      return null;
    }
    switch (c.tipo) {
      case 'texto':
      case 'email': {
        const t = c.mayusculas ? String(bruto).trim().toUpperCase() : String(bruto).trim();
        if (c.max && t.length > c.max) throw new BadRequestException(`${c.etiqueta}: máximo ${c.max} caracteres`);
        if (c.tipo === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) throw new BadRequestException(`${c.etiqueta}: correo no válido`);
        return t;
      }
      case 'numero': {
        const n = Number(bruto);
        if (!Number.isFinite(n)) throw new BadRequestException(`${c.etiqueta}: debe ser un número`);
        if (c.decimales === 0 && !Number.isInteger(n)) throw new BadRequestException(`${c.etiqueta}: debe ser un número entero`);
        if (c.min !== undefined && n < c.min) throw new BadRequestException(`${c.etiqueta}: no puede ser menor que ${c.min}`);
        if (c.maxValor !== undefined && n > c.maxValor) throw new BadRequestException(`${c.etiqueta}: no puede ser mayor que ${c.maxValor}`);
        return n;
      }
      case 'opcion': {
        if (!c.valores?.some((o) => o.valor === bruto)) throw new BadRequestException(`${c.etiqueta}: elección no válida`);
        return bruto;
      }
      case 'estado': {
        if (bruto !== 'ACTIVO' && bruto !== 'INACTIVO') throw new BadRequestException('Estado no válido');
        return bruto;
      }
      case 'ref': {
        const n = Number(bruto);
        if (!Number.isInteger(n) || n <= 0) throw new BadRequestException(`${c.etiqueta}: elección no válida`);
        return n;
      }
    }
  }

  private traducir(e: any, d: CatalogoDef): never {
    if (e?.code === '23505') throw new ConflictException(d.duplicado ?? `Ya existe ${d.femenino ? 'una' : 'un'} ${d.singular} con ese nombre`);
    if (e?.code === '23503') throw new BadRequestException('Uno de los datos elegidos ya no existe');
    if (e?.code === '23514') throw new BadRequestException('Algún dato no es válido');
    throw e;
  }

  private async fila(d: CatalogoDef, id: number) {
    const r = await this.db.query(`${this.select(d)} WHERE t.id = $1`, [id]);
    if (!r.rowCount) throw new NotFoundException(`No encontré ese ${d.singular}`);
    return r.rows[0];
  }

  async crear(clave: string, body: Record<string, any>, usuarioId: number) {
    const d = await this.def(clave, usuarioId);
    const cols: string[] = [];
    const vals: any[] = [];
    for (const c of d.campos) {
      if (c.tipo === 'estado' && body[c.campo] === undefined) continue; // el estado nace ACTIVO
      cols.push(c.campo);
      vals.push(this.valor(c, body[c.campo]));
    }
    try {
      const r = await this.db.query(`INSERT INTO ${d.tabla} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`, vals);
      return await this.fila(d, Number(r.rows[0].id));
    } catch (e) {
      this.traducir(e, d);
    }
  }

  async editar(clave: string, id: number, body: Record<string, any>, usuarioId: number) {
    const d = await this.def(clave, usuarioId);
    await this.fila(d, id);
    // solo se cambian los campos que llegan; el resto queda como está
    const campos = d.campos.filter((c) => body[c.campo] !== undefined);
    if (!campos.length) return this.fila(d, id);
    const vals = campos.map((c) => this.valor(c, body[c.campo]));
    try {
      await this.db.query(`UPDATE ${d.tabla} SET ${campos.map((c, i) => `${c.campo} = $${i + 1}`).join(', ')} WHERE id = $${campos.length + 1}`, [...vals, id]);
      return await this.fila(d, id);
    } catch (e) {
      this.traducir(e, d);
    }
  }

  async borrar(clave: string, id: number, usuarioId: number) {
    const d = await this.def(clave, usuarioId);
    await this.fila(d, id);
    for (const q of d.usos ?? []) {
      if ((await this.db.query(q, [id])).rowCount) {
        throw new ConflictException(`Este ${d.singular} ya se usa en otros registros${d.campos.some((c) => c.tipo === 'estado') ? ': desactívalo en vez de borrarlo' : ''}`);
      }
    }
    if (d.hijo && !d.hijosEnCascada) {
      const h = catalogoPorClave(d.hijo)!;
      const n = await this.db.query(`SELECT 1 FROM ${h.tabla} WHERE ${h.padre!.fk} = $1 LIMIT 1`, [id]);
      if (n.rowCount) throw new ConflictException(`Primero borra sus ${h.titulo.toLowerCase()}`);
    }
    try {
      await this.db.query(`DELETE FROM ${d.tabla} WHERE id = $1`, [id]);
    } catch (e) {
      this.traducir(e, d);
    }
    return { id };
  }
}
