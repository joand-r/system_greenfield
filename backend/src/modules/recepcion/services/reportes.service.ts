import { Injectable } from '@nestjs/common';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';
import { Fila } from '@/database/fila';
import { PERMISO_FAMILIA } from '@/common/tipos/personal';
import { hoyBolivia } from '../../propiedades/domain/validadores';
import { esFechaIso } from '../domain/fechas';
import { DocumentosRepository } from '../repositories/documentos.repository';
import { ReportesRepository } from '../repositories/reportes.repository';

type Usuario = { id: number };

const TOPE = 5000;
const DIAS_AVISO = 30;

const dia = (iso: string): Date => {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
};
const DIA_MS = 86400000;
const diasEntre = (a: string, b: string): number => Math.round((dia(a).getTime() - dia(b).getTime()) / DIA_MS);
const sumarDias = (iso: string, n: number): string =>
  new Date(dia(iso).getTime() + n * DIA_MS).toISOString().slice(0, 10);

const diasParaCumple = (nac: string, hoy: string): number => {
  const [, m, d] = nac.slice(0, 10).split('-').map(Number);
  const anio = Number(hoy.slice(0, 4));
  const fecha = (y: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const esteAnio = diasEntre(fecha(anio), hoy);
  return esteAnio >= 0 ? esteAnio : diasEntre(fecha(anio + 1), hoy);
};

@Injectable()
export class ReportesService {
  constructor(
    private readonly permisos: PermisosService,
    private readonly repo: ReportesRepository,
    private readonly documentos: DocumentosRepository,
  ) {}

  async datos(u: Usuario, f: { desde?: string; hasta?: string }) {
    const conFamilia = await this.permisos.tieneAcceso(u.id, PERMISO_FAMILIA);
    const hasta = esFechaIso(f.hasta) ? f.hasta : hoyBolivia();
    const desde = esFechaIso(f.desde) ? f.desde : sumarDias(hasta, -29);
    const [docs, entradas, salidas, items, personal, contactos] = await Promise.all([
      this.documentos.delPeriodo(desde, hasta, TOPE + 1),
      this.repo.entradasDelPeriodo(desde, hasta, TOPE + 1),
      this.repo.salidasDelPeriodo(desde, hasta, TOPE + 1),
      this.repo.itemsConStock(),
      this.repo.personalCompleto(conFamilia),
      this.repo.contactosCompletos(),
    ]);
    const corta = (r: Fila[]) => r.length > TOPE;
    return {
      desde,
      hasta,
      hoy: hoyBolivia(),
      recortado: corta(docs) || corta(entradas) || corta(salidas),
      documentos: docs.slice(0, TOPE),
      entradas: entradas.slice(0, TOPE),
      salidas: salidas.slice(0, TOPE),
      items,
      personal,
      contactos,
    };
  }

  async inicio(u: Usuario) {
    const hoy = hoyBolivia();
    const [vDoc, vInv, vPer, vCon] = await Promise.all(
      ['rec_documentos', 'rec_inventario', 'rec_personal', 'rec_contactos'].map((k) =>
        this.permisos.tieneAcceso(u.id, k),
      ),
    );
    const salida: Record<string, unknown> = {
      hoy,
      puede: { documentos: vDoc, inventario: vInv, personal: vPer, contactos: vCon },
    };

    if (vDoc) {
      const ini = sumarDias(hoy, -13);
      const [serie, ultimos] = await Promise.all([this.documentos.serieDiaria(ini, hoy), this.documentos.ultimos(6)]);
      const porDia = new Map<string, Fila>(serie.map((r) => [r.fecha, r]));
      const dias = Array.from({ length: 14 }, (_, i) => {
        const f = sumarDias(ini, i);
        const x = porDia.get(f);
        return { fecha: f, recibidos: x?.recibidos ?? 0, enviados: x?.enviados ?? 0 };
      });
      salida.documentos = { dias, ultimos };
    }

    if (vInv) {
      const [bajo, hoyMov, serie, total] = await Promise.all([
        this.repo.itemsBajoMinimo(8),
        this.repo.movimientosDeHoy(hoy),
        this.repo.salidasPorDia(sumarDias(hoy, -13), hoy),
        this.repo.totalItemsActivos(),
      ]);
      const porDia = new Map<string, number>(serie.map((r) => [r.fecha, r.cantidad]));
      salida.inventario = {
        ...hoyMov,
        items: total.items,
        bajoMinimo: total.bajo,
        bajo,
        salidasPorDia: Array.from({ length: 14 }, (_, i) => {
          const f = sumarDias(hoy, -13 + i);
          return { fecha: f, cantidad: porDia.get(f) ?? 0 };
        }),
      };
    }

    if (vPer) {
      const r = await this.repo.personalActivoParaInicio(await this.permisos.tieneAcceso(u.id, PERMISO_FAMILIA));
      const cumples = r
        .filter((x) => x.nac)
        .map((x) => ({ id: x.id, nombre: x.nombre, cargo: x.cargo, fecha: x.nac, dias: diasParaCumple(x.nac, hoy) }))
        .filter((x) => x.dias <= DIAS_AVISO)
        .sort((a, b) => a.dias - b.dias);
      const vencimientos = r
        .flatMap((x) =>
          [
            { documento: 'Licencia', vence: x.lic },
            { documento: 'Carnet', vence: x.carnet },
          ]
            .filter((d) => d.vence)
            .map((d) => ({
              id: x.id,
              nombre: x.nombre,
              cargo: x.cargo,
              documento: d.documento,
              vence: d.vence,
              dias: diasEntre(d.vence, hoy),
            })),
        )
        .filter((x) => x.dias <= DIAS_AVISO)
        .sort((a, b) => a.dias - b.dias);
      salida.personal = {
        activos: r.length,
        cumples: cumples.slice(0, 6),
        cumplesTotal: cumples.length,
        vencimientos: vencimientos.slice(0, 6),
        vencimientosTotal: vencimientos.length,
        incompletas: r.filter((x) => !x.nac || !x.celular_personal || !x.emergencia_nombre).length,
      };
    }

    if (vCon) {
      const r = await this.repo.contactosPorCategoria();
      salida.contactos = {
        total: r.reduce((t, x) => t + x.n, 0),
        porCategoria: Object.fromEntries(r.map((x) => [x.categoria, x.n])),
      };
    }
    return salida;
  }
}
