import { Injectable } from '@nestjs/common';
import { decimal, entero, fecha, hoyBolivia, mal, texto } from '../domain/validadores';
import { PropiedadesContexto, Ctx, Usuario } from './contexto.service';
import { LotesRepository } from '../repositories/lotes.repository';
import type { GuardarLoteDto, DividirLoteDto, GuardarCampanaDto, GuardarLoteCampanaDto } from '../dto/lotes.dto';

@Injectable()
export class LotesService {
  constructor(
    private readonly ctx: PropiedadesContexto,
    private readonly lotes: LotesRepository,
  ) {}

  private codigoLote(v: unknown): string {
    const c = (texto(v, 'El código del lote', { max: 30, requerido: true }) as string)
      .toUpperCase()
      .replace(/\s+/g, ' ');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(c)) mal('El código solo puede tener letras, números y los signos - _ . /');
    return c;
  }

  private async superficieSublotes(x: Ctx, madreId: number, exceptoId?: number): Promise<number> {
    const r = await this.lotes.superficieDeSublotes(x.c, madreId, exceptoId ?? null);
    return r.rows[0].s;
  }

  private verificarSuperficieSublotes(total: number, madre: { codigo: string; superficie: number }) {
    if (total > madre.superficie + 0.005)
      mal(
        `Los sublotes suman ${Math.round(total * 100) / 100} ha y el lote ${madre.codigo} tiene ${madre.superficie} ha`,
      );
  }

  guardarLote(u: Usuario, d: GuardarLoteDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const codigo = this.codigoLote(d?.codigo);
      const nombre = (texto(d?.nombre, 'El nombre del lote', { max: 80 }) as string | null) ?? codigo;
      const superficie = decimal(d?.superficieHa ?? 0, 'La superficie', { min: 0 }) as number;
      const usoId = await this.ctx.valorLista(x, entero(d?.usoId, 'El uso', true), 'uso_lote', 'El uso');
      const activo = d?.activo !== false;
      if (d?.id) {
        const id = entero(d.id, 'El lote') as number;
        const l = await this.ctx.fila(this.lotes.lugarYPadreDeLote(x.c, id), 'El lote no existe');
        this.ctx.enAlcance(x, l.l);
        const dup = await this.lotes.codigoEnUsoPorOtro(x.c, l.l, codigo, id);
        if (dup.rows.length) mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
        if (l.padre) {
          const m = await this.ctx.fila(this.lotes.codigoYSuperficie(x.c, l.padre), 'El lote madre no existe');
          this.verificarSuperficieSublotes((await this.superficieSublotes(x, l.padre, id)) + superficie, {
            codigo: m.codigo,
            superficie: m.s,
          });
        } else {
          const hijos = await this.superficieSublotes(x, id);
          if (hijos > 0) this.verificarSuperficieSublotes(hijos, { codigo, superficie });
        }
        const antes = await this.ctx.foto(x, 'lote', id);
        await this.lotes.actualizarLote(x.c, codigo, nombre, superficie, usoId, activo, id);
        await this.ctx.audCambio(x, 'lote', id, antes);
        return { ok: true, id };
      }
      const lugarId = entero(d?.propiedadId, 'La propiedad') as number;
      this.ctx.enAlcance(x, lugarId);
      const dup = await this.lotes.codigoExiste(x.c, lugarId, codigo);
      if (dup.rows.length) mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
      const r = await this.lotes.insertarLote(x.c, lugarId, codigo, nombre, superficie, usoId, activo);
      await this.ctx.audCrear(x, 'lote', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  dividirLote(u: Usuario, d: DividirLoteDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const madreId = entero(d?.loteId, 'El lote') as number;
      const m = await this.ctx.fila(this.lotes.datosParaDividir(x.c, madreId), 'El lote no existe');
      this.ctx.enAlcance(x, m.l);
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
        const dup = await this.lotes.codigoExiste(x.c, m.l, codigo);
        if (dup.rows.length) mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
        const sup = decimal(q?.superficieHa, `La superficie de ${codigo}`, { mayorQueCero: true }) as number;
        suma += sup;
        nuevos.push({ codigo, sup });
      }
      this.verificarSuperficieSublotes(suma, { codigo: m.codigo, superficie: m.s });
      const ids: number[] = [];
      for (const n of nuevos) {
        const r = await this.lotes.insertarSublote(x.c, m.l, n.codigo, n.sup, m.uso, madreId);
        ids.push(r.rows[0].id);
        await this.lotes.copiarCampanasAbiertas(x.c, r.rows[0].id, madreId);
      }
      await this.ctx.aud(x, 'DIVIDIR', 'lote', madreId, { Lote: m.codigo, Sublotes: nuevos.map((n) => n.codigo) });
      return { ok: true, id: madreId, ids };
    });
  }

  guardarCampana(u: Usuario, d: GuardarCampanaDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const nombre = texto(d?.nombre, 'El nombre de la campaña', { max: 80, requerido: true }) as string;
      const tipo = ['verano', 'invierno', 'otra'].includes(d?.tipo ?? '') ? d?.tipo : 'otra';
      const inicio = fecha(d?.inicio, 'La fecha de inicio') as string;
      const fin = fecha(d?.fin, 'La fecha de fin', true);
      if (fin && fin < inicio) mal('El fin no puede ser antes del inicio');
      const dup = await this.lotes.campanaPorNombre(x.c, nombre);
      if (dup.rowCount) mal(`Ya existe la campaña ${nombre}`);
      const r = await this.lotes.insertarCampana(x.c, nombre, tipo, inicio, fin);
      await this.ctx.audCrear(x, 'campana', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }

  cerrarCampana(u: Usuario, id: number, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      await this.ctx.fila(this.lotes.campanaExiste(x.c, id), 'La campaña no existe');
      const antes = await this.ctx.foto(x, 'campana', id);
      await this.lotes.cerrarCampana(x.c, hoyBolivia(), id);
      await this.ctx.audCambio(x, 'campana', id, antes, 'CERRAR');
      return { ok: true };
    });
  }

  guardarLoteCampana(u: Usuario, d: GuardarLoteCampanaDto, ip?: string) {
    return this.ctx.tx(u, ip, async (x) => {
      const loteId = entero(d?.loteId, 'El lote') as number;
      const l = await this.ctx.fila(this.lotes.lugarDeLote(x.c, loteId), 'El lote no existe');
      this.ctx.enAlcance(x, l.l);
      const hijos = await this.lotes.tieneSublotes(x.c, loteId);
      if (hijos.rows.length) mal('Este lote está dividido: asigna el cultivo a cada sublote');
      const campanaId = entero(d?.campanaId, 'La campaña') as number;
      const cultivoId = (await this.ctx.valorLista(
        x,
        entero(d?.cultivoId, 'El cultivo'),
        'cultivo',
        'El cultivo',
      )) as number;
      const siembra = fecha(d?.siembra, 'La siembra', true);
      const cosecha = fecha(d?.cosecha, 'La cosecha', true);
      if (siembra && cosecha && cosecha < siembra) mal('La cosecha no puede ser antes de la siembra');
      const previo = (await this.lotes.loteCampanaDe(x.c, loteId, campanaId)).rows[0]?.id ?? null;
      const antes = await this.ctx.foto(x, 'lote_campana', previo);
      const r = await this.lotes.guardarLoteCampana(x.c, loteId, campanaId, cultivoId, siembra, cosecha);
      if (previo) await this.ctx.audCambio(x, 'lote_campana', r.rows[0].id, antes);
      else await this.ctx.audCrear(x, 'lote_campana', r.rows[0].id);
      return { ok: true, id: r.rows[0].id };
    });
  }
}
