import type { DatosPropiedades } from '../../../services/propiedades/usePropiedades';
import type { TonoFila } from '../../ui/TablaDatos';
import { etiquetaLote, type IncidenteItem, type Salida, type TipoIncidente } from '../types';

export type TipoKardex = 'entrada' | 'devolucion' | 'salida' | 'carga' | 'traspaso' | 'ajuste' | 'incidente';

export const TEXTO_KARDEX: Record<TipoKardex, string> = {
  entrada: 'Entrada',
  devolucion: 'Devolución',
  salida: 'Salida',
  carga: 'Carga de combustible',
  traspaso: 'Traspaso',
  ajuste: 'Ajuste',
  incidente: 'Incidente',
};

export const TONO_KARDEX: Record<TipoKardex, TonoFila> = {
  entrada: 'ok',
  devolucion: 'ok',
  salida: 'aviso',
  carga: 'aviso',
  traspaso: 'info',
  ajuste: 'neutro',
  incidente: 'peligro',
};

export const TEXTO_INCIDENTE: Record<TipoIncidente, string> = { dano: 'Daño', perdida: 'Pérdida', robo: 'Robo' };

export interface FilaKardex {
  clave: string;
  fecha: string;
  tipo: TipoKardex;
  documento: string;
  depositoId: number;
  entra: number;
  sale: number;
  saldo: number;
  detalle: string;
  costoUnit: number | null;
}

export interface FilaUso {
  clave: string;
  fecha: string;
  tipo: 'salida' | 'carga';
  documento: string;
  depositoId: number;
  quien: string;
  para: string;
  cantidad: number;
  devuelto: number;
  estado: 'entregada' | 'en_uso' | 'devuelta' | 'anulada' | 'carga';
}

const redondear = (n: number) => Math.round(n * 1000) / 1000;
const unir = (...partes: (string | null | undefined | false)[]) => partes.filter(Boolean).join(' · ');

export const movimientosDeItem = (p: DatosPropiedades, itemId: number): Omit<FilaKardex, 'saldo'>[] => {
  const e = p.e;
  const visibles = new Set(p.depositosVisibles.map((d) => d.id));
  const nombreDep = (id: number) => e.depositos.find((d) => d.id === id)?.nombre ?? '—';
  const equipo = (id: number | null) => (id ? (e.equipos.find((q) => q.id === id)?.codigo ?? null) : null);
  const lote = (id: number | null) => (id ? etiquetaLote(e.lotes.find((l) => l.id === id)) : null);
  const r: Omit<FilaKardex, 'saldo'>[] = [];

  e.entradas.forEach((x) =>
    x.items.forEach((l, i) => {
      if (l.itemId !== itemId || !visibles.has(x.depositoId)) return;
      r.push({
        clave: `ent-${x.id}-${i}`,
        fecha: x.fecha,
        tipo: 'entrada',
        documento: x.numero,
        depositoId: x.depositoId,
        entra: l.cantidad,
        sale: 0,
        detalle: unir(
          x.proveedorId ? e.proveedores.find((q) => q.id === x.proveedorId)?.nombre : 'Sin proveedor',
          x.nroDocumento && `Doc. ${x.nroDocumento}`,
        ),
        costoUnit: l.costoUnit,
      });
    }),
  );

  e.salidas
    .filter((s) => s.estado === 'emitida')
    .forEach((s) =>
      s.items.forEach((l, i) => {
        if (l.itemId !== itemId || !visibles.has(s.depositoId)) return;
        const mant = e.mantenimientos.find((m) => m.salidaId === s.id);
        const para = mant
          ? `Mantenimiento de ${equipo(mant.equipoId) ?? 'equipo'}`
          : unir(s.destino === 'campamento' ? unir('Campamento', s.nota) : equipo(s.equipoId), lote(s.loteId), s.labor);
        r.push({
          clave: `sal-${s.id}-${i}`,
          fecha: s.fecha,
          tipo: 'salida',
          documento: s.numero,
          depositoId: s.depositoId,
          entra: 0,
          sale: l.cantidad,
          detalle: unir(s.entregadoA || null, para),
          costoUnit: null,
        });
        if (l.devuelto > 0)
          r.push({
            clave: `dev-${s.id}-${i}`,
            fecha: s.fecha,
            tipo: 'devolucion',
            documento: s.numero,
            depositoId: s.depositoId,
            entra: l.devuelto,
            sale: 0,
            detalle: 'Lo que volvió al depósito',
            costoUnit: null,
          });
      }),
    );

  e.cargas.forEach((c) => {
    if (c.itemId !== itemId || !visibles.has(c.depositoId)) return;
    r.push({
      clave: `car-${c.id}`,
      fecha: c.fecha,
      tipo: 'carga',
      documento: '—',
      depositoId: c.depositoId,
      entra: 0,
      sale: c.litros,
      detalle: unir(equipo(c.equipoId), c.operadorId ? p.operador(c.operadorId) : null, lote(c.loteId), c.labor),
      costoUnit: null,
    });
  });

  e.traspasos.forEach((t) =>
    t.items.forEach((l, i) => {
      if (l.itemId !== itemId) return;
      if (visibles.has(t.origenId))
        r.push({
          clave: `tra-s-${t.id}-${i}`,
          fecha: t.fecha,
          tipo: 'traspaso',
          documento: t.numero,
          depositoId: t.origenId,
          entra: 0,
          sale: l.cantidad,
          detalle: unir(`Hacia ${nombreDep(t.destinoId)}`, t.nota),
          costoUnit: null,
        });
      if (visibles.has(t.destinoId))
        r.push({
          clave: `tra-e-${t.id}-${i}`,
          fecha: t.fecha,
          tipo: 'traspaso',
          documento: t.numero,
          depositoId: t.destinoId,
          entra: l.cantidad,
          sale: 0,
          detalle: unir(`Desde ${nombreDep(t.origenId)}`, t.nota),
          costoUnit: null,
        });
    }),
  );

  const incidentePorAjuste = new Map<number, IncidenteItem>(e.incidentes.map((x) => [x.ajusteId, x]));
  e.ajustes.forEach((a) => {
    if (a.itemId !== itemId || !visibles.has(a.depositoId)) return;
    const inc = incidentePorAjuste.get(a.id);
    r.push({
      clave: `aju-${a.id}`,
      fecha: a.fecha,
      tipo: inc ? 'incidente' : 'ajuste',
      documento: a.conteoId ? `Conteo ${a.conteoId}` : '—',
      depositoId: a.depositoId,
      entra: a.cantidad > 0 ? a.cantidad : 0,
      sale: a.cantidad < 0 ? -a.cantidad : 0,
      detalle: inc ? unir(TEXTO_INCIDENTE[inc.tipo], inc.descripcion) : unir(p.lista(a.motivoId), a.nota),
      costoUnit: null,
    });
  });

  return r;
};

export const kardexDeItem = (p: DatosPropiedades, itemId: number, depositoId: number | null) => {
  const todas = movimientosDeItem(p, itemId);
  const filas = todas
    .filter((x) => depositoId == null || x.depositoId === depositoId)
    .sort(
      (a, b) =>
        a.fecha.localeCompare(b.fecha) ||
        Number(b.entra > 0) - Number(a.entra > 0) ||
        a.clave.localeCompare(b.clave, undefined, { numeric: true }),
    );
  let saldo = 0;
  const conSaldo: FilaKardex[] = filas.map((x) => {
    saldo = redondear(saldo + x.entra - x.sale);
    return { ...x, saldo };
  });
  return { filas: conSaldo, saldo, depositosConMovimiento: [...new Set(todas.map((x) => x.depositoId))] };
};

export const usoDeItem = (p: DatosPropiedades, itemId: number): FilaUso[] => {
  const e = p.e;
  const visibles = new Set(p.depositosVisibles.map((d) => d.id));
  const equipo = (id: number | null) => (id ? (e.equipos.find((q) => q.id === id)?.codigo ?? null) : null);
  const lote = (id: number | null) => (id ? etiquetaLote(e.lotes.find((l) => l.id === id)) : null);
  const r: FilaUso[] = [];

  e.salidas.forEach((s: Salida) =>
    s.items.forEach((l, i) => {
      if (l.itemId !== itemId || !visibles.has(s.depositoId)) return;
      const mant = e.mantenimientos.find((m) => m.salidaId === s.id);
      const pendiente = redondear(l.cantidad - l.devuelto);
      r.push({
        clave: `sal-${s.id}-${i}`,
        fecha: s.fecha,
        tipo: 'salida',
        documento: s.numero,
        depositoId: s.depositoId,
        quien: s.entregadoA || '—',
        para: mant
          ? `Mantenimiento de ${equipo(mant.equipoId) ?? 'equipo'}`
          : unir(
              s.destino === 'campamento' ? unir('Campamento', s.nota) : equipo(s.equipoId),
              lote(s.loteId),
              s.labor,
            ) || '—',
        cantidad: l.cantidad,
        devuelto: l.devuelto,
        estado:
          s.estado === 'anulada' ? 'anulada' : pendiente > 0 ? 'en_uso' : l.devuelto > 0 ? 'devuelta' : 'entregada',
      });
    }),
  );

  e.cargas.forEach((c) => {
    if (c.itemId !== itemId || !visibles.has(c.depositoId)) return;
    r.push({
      clave: `car-${c.id}`,
      fecha: c.fecha,
      tipo: 'carga',
      documento: '—',
      depositoId: c.depositoId,
      quien: c.operadorId ? p.operador(c.operadorId) : '—',
      para: unir(equipo(c.equipoId), lote(c.loteId), c.labor) || '—',
      cantidad: c.litros,
      devuelto: 0,
      estado: 'carga',
    });
  });

  return r.sort(
    (a, b) => b.fecha.localeCompare(a.fecha) || b.clave.localeCompare(a.clave, undefined, { numeric: true }),
  );
};
