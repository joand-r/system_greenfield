import { comoErrorPg } from '@/common/tipos/errores';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CampoDef, CatalogoDef, catalogoPorClave } from '../catalogos.config';
import { CatalogosRepository, FilaCatalogo } from '../repositories/catalogos.repository';

@Injectable()
export class CatalogosService {
  constructor(private readonly repo: CatalogosRepository) {}

  private async def(clave: string, usuarioId: number): Promise<CatalogoDef> {
    const d = catalogoPorClave(clave);
    if (!d) throw new NotFoundException('Ese catálogo no existe');
    if (!(await this.repo.tieneAcceso(usuarioId, d.permiso)))
      throw new ForbiddenException('No tienes permiso para este catálogo');
    return d;
  }

  async definicion(clave: string, usuarioId: number) {
    const d = await this.def(clave, usuarioId);
    const campos = [];
    for (const c of d.campos) {
      const base: Record<string, unknown> = {
        valores: c.valores,
        campo: c.campo,
        etiqueta: c.etiqueta,
        tipo: c.tipo,
        requerido: !!c.requerido,
        max: c.max,
        decimales: c.decimales,
        min: c.min,
        maxValor: c.maxValor,
        ayuda: c.ayuda,
        soloFormulario: !!c.soloFormulario,
      };
      if (c.tipo === 'ref' && c.ref) base.opciones = await this.repo.opcionesDeReferencia(c.ref);
      campos.push(base);
    }
    for (const x of d.extras ?? [])
      campos.push({
        campo: x.campo,
        etiqueta: x.etiqueta,
        tipo: 'texto',
        requerido: false,
        soloFormulario: false,
        soloLectura: true,
      });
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

  async listar(clave: string, usuarioId: number, padreId?: number) {
    const d = await this.def(clave, usuarioId);
    return this.repo.listar(d, padreId);
  }

  private valor(c: CampoDef, bruto: unknown): unknown {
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
        if (c.tipo === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t))
          throw new BadRequestException(`${c.etiqueta}: correo no válido`);
        return t;
      }
      case 'numero': {
        const n = Number(bruto);
        if (!Number.isFinite(n)) throw new BadRequestException(`${c.etiqueta}: debe ser un número`);
        if (c.decimales === 0 && !Number.isInteger(n))
          throw new BadRequestException(`${c.etiqueta}: debe ser un número entero`);
        if (c.min !== undefined && n < c.min)
          throw new BadRequestException(`${c.etiqueta}: no puede ser menor que ${c.min}`);
        if (c.maxValor !== undefined && n > c.maxValor)
          throw new BadRequestException(`${c.etiqueta}: no puede ser mayor que ${c.maxValor}`);
        return n;
      }
      case 'opcion': {
        if (!c.valores?.some((o) => o.valor === bruto))
          throw new BadRequestException(`${c.etiqueta}: elección no válida`);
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

  private traducir(causa: unknown, d: CatalogoDef): never {
    const e = comoErrorPg(causa);
    if (e?.code === '23505')
      throw new ConflictException(d.duplicado ?? `Ya existe ${d.femenino ? 'una' : 'un'} ${d.singular} con ese nombre`);
    if (e?.code === '23503') throw new BadRequestException('Uno de los datos elegidos ya no existe');
    if (e?.code === '23514') throw new BadRequestException('Algún dato no es válido');
    throw e;
  }

  private async fila(d: CatalogoDef, id: number): Promise<FilaCatalogo> {
    const fila = await this.repo.buscar(d, id);
    if (!fila) throw new NotFoundException(`No encontré ese ${d.singular}`);
    return fila;
  }

  async crear(clave: string, body: Record<string, unknown>, usuarioId: number) {
    const d = await this.def(clave, usuarioId);
    const cols: string[] = [];
    const vals: unknown[] = [];
    for (const c of d.campos) {
      if (c.tipo === 'estado' && body[c.campo] === undefined) continue;
      cols.push(c.campo);
      vals.push(this.valor(c, body[c.campo]));
    }
    try {
      const id = await this.repo.insertar(d, cols, vals);
      return await this.fila(d, id);
    } catch (e) {
      this.traducir(e, d);
    }
  }

  async editar(clave: string, id: number, body: Record<string, unknown>, usuarioId: number) {
    const d = await this.def(clave, usuarioId);
    await this.fila(d, id);
    const campos = d.campos.filter((c) => body[c.campo] !== undefined);
    if (!campos.length) return this.fila(d, id);
    const vals = campos.map((c) => this.valor(c, body[c.campo]));
    try {
      await this.repo.actualizar(
        d,
        campos.map((c) => c.campo),
        vals,
        id,
      );
      return await this.fila(d, id);
    } catch (e) {
      this.traducir(e, d);
    }
  }

  async borrar(clave: string, id: number, usuarioId: number) {
    const d = await this.def(clave, usuarioId);
    await this.fila(d, id);
    for (const q of d.usos ?? []) {
      if (await this.repo.estaEnUso(q, id)) {
        throw new ConflictException(
          `Este ${d.singular} ya se usa en otros registros${d.campos.some((c) => c.tipo === 'estado') ? ': desactívalo en vez de borrarlo' : ''}`,
        );
      }
    }
    if (d.hijo && !d.hijosEnCascada) {
      const h = catalogoPorClave(d.hijo)!;
      if (await this.repo.tieneHijos(h.tabla, h.padre!.fk, id))
        throw new ConflictException(`Primero borra sus ${h.titulo.toLowerCase()}`);
    }
    try {
      await this.repo.eliminar(d, id);
    } catch (e) {
      this.traducir(e, d);
    }
    return { id };
  }
}
