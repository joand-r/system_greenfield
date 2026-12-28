import { cant } from '../dominio/format';
import { tramoCarga } from '../../../services/propiedades/store';
import { fechaDMA, type ColumnaReporte, type FilaReporte, type ModeloReporte } from '../../reportes/modelo';
import { ordenarLotes } from '../types';
import { etiquetaResultado, resultadosDeMantenimiento } from '../equipos/plazosMantenimiento';
import {
  bsTexto,
  contexto,
  cumple,
  cumpleTexto,
  dentro,
  idsDe,
  litrosTexto,
  medidor,
  nombreArchivo,
  num,
  periodoTexto,
  r2,
  r3,
  textoFiltro,
  totalesDe,
  unir,
  valores,
  type Contexto,
  type F,
  type P,
} from './comun';

type TipoEv = 'consumible' | 'combustible' | 'mantenimiento' | 'uso';
const TEXTO_EV: Record<TipoEv, string> = {
  consumible: 'Consumible',
  combustible: 'Combustible',
  mantenimiento: 'Mantenimiento',
  uso: 'Uso',
};

interface Evento {
  id: string;
  fecha: string;
  tipo: TipoEv;
  equipoId: number | null;
  loteId: number | null;
  labor: string;
  titulo: string;
  nota: string;
  desc: string;
  cantidad: number | null;
  unidad: string;
  valor: number;
  quien: string;
}

const eventos = (p: P, f: F, c: Contexto, opc: { mantenimiento: boolean; campana: boolean }): Evento[] => {
  const equipoSel = idsDe(f.equipoId);
  const loteSel = idsDe(f.loteId);
  const lotesCampana = opc.campana ? campanaLotes(p, f) : null;
  const ev: Evento[] = [];
  const ok = (e: Evento): boolean => {
    const q = e.equipoId != null ? c.equipos.get(e.equipoId) : null;
    if (q && !c.enAlcance(q.propiedadId)) return false;
    if (e.equipoId != null && !q) return false;
    if (equipoSel && (e.equipoId == null || !equipoSel.has(e.equipoId))) return false;
    if (loteSel && (e.loteId == null || !loteSel.has(e.loteId))) return false;
    if (lotesCampana && (e.loteId == null || !lotesCampana.has(e.loteId))) return false;
    if (!cumpleTexto(f.tipo, e.tipo)) return false;
    if (!c.laborOk(e.labor)) return false;
    return c.coincide(
      c.codigoEquipo(e.equipoId),
      c.equipos.get(e.equipoId ?? -1)?.nombre,
      c.codigoLote(e.loteId),
      e.labor,
      e.desc,
      e.quien,
    );
  };
  const poner = (x: Omit<Evento, 'desc'>) => {
    const e: Evento = { ...x, desc: unir(x.titulo, x.nota) };
    if (ok(e)) ev.push(e);
  };

  const salidaDeMant = new Set(p.e.mantenimientos.map((m) => m.salidaId).filter((x): x is number => x != null));
  p.e.salidas.forEach((s) => {
    if (s.estado !== 'emitida' || !dentro(f, s.fecha) || !c.depEnAlcance(s.depositoId) || salidaDeMant.has(s.id))
      return;
    if (s.equipoId == null && s.loteId == null) return;
    const quien = s.entregadoA || (s.personaId != null ? p.operador(s.personaId) : '');
    s.items.forEach((l, i) => {
      const cantidad = r3(l.cantidad - l.devuelto);
      if (cantidad <= 0) return;
      poner({
        id: `s${s.id}-${i}`,
        fecha: s.fecha,
        tipo: 'consumible',
        equipoId: s.equipoId,
        loteId: s.loteId,
        labor: s.labor,
        titulo: c.nombreItem(l.itemId),
        nota: '',
        cantidad,
        unidad: c.unidadItem(l.itemId),
        valor: r2(cantidad * c.costoDe(l.itemId)),
        quien,
      });
    });
  });

  p.e.cargas.forEach((g) => {
    if (!dentro(f, g.fecha) || !c.depEnAlcance(g.depositoId)) return;
    poner({
      id: `c${g.id}`,
      fecha: g.fecha,
      tipo: 'combustible',
      equipoId: g.equipoId,
      loteId: g.loteId,
      labor: g.labor,
      titulo: c.nombreItem(g.itemId),
      nota: c.nombreDeposito(g.depositoId),
      cantidad: g.litros,
      unidad: 'L',
      valor: r2(g.litros * c.costoDe(g.itemId)),
      quien: g.operadorId != null ? p.operador(g.operadorId) : '',
    });
  });

  p.e.bitacora.forEach((b) => {
    if (!dentro(f, b.fecha)) return;
    const q = c.equipos.get(b.equipoId);
    if (!q) return;
    poner({
      id: `b${b.id}`,
      fecha: b.fecha,
      tipo: 'uso',
      equipoId: b.equipoId,
      loteId: b.loteId,
      labor: b.labor,
      titulo: (b.origen && b.destino ? `${b.origen} → ${b.destino}` : b.origen || b.destino) || 'Trabajo del equipo',
      nota: b.nota || '',
      cantidad: Math.max(0, r3(b.lecturaFinal - b.lecturaInicial)),
      unidad: medidor(q.tipoMedidor),
      valor: 0,
      quien: b.operadorId != null ? p.operador(b.operadorId) : '',
    });
  });

  if (opc.mantenimiento) {
    p.e.mantenimientos.forEach((m) => {
      if (!dentro(f, m.fecha)) return;
      const taller = m.tallerId != null ? p.e.talleres.find((t) => t.id === m.tallerId)?.nombre : 'Propio';
      const insumos = m.insumos.reduce((t, l) => t + l.cantidad * c.costoDe(l.itemId), 0);
      const usados = m.insumos.length
        ? `Insumos: ${m.insumos.map((l) => `${c.nombreItem(l.itemId)} ${cant(l.cantidad)} ${c.unidadItem(l.itemId)}`.trim()).join(', ')}`
        : '';
      const equipo = c.equipos.get(m.equipoId);
      const resultado = equipo
        ? resultadosDeMantenimiento(p.e, equipo, m)
            .filter((x) => x.resultado.veredicto !== 'primera')
            .map((x) => `${x.nombre} ${etiquetaResultado(x.resultado)}`)
            .join(', ')
        : '';
      poner({
        id: `m${m.id}`,
        fecha: m.fecha,
        tipo: 'mantenimiento',
        equipoId: m.equipoId,
        loteId: null,
        labor: '',
        titulo: unir(m.tipo === 'preventivo' ? 'Preventivo' : 'Correctivo', m.descripcion),
        nota: unir(taller, usados, resultado ? `Resultado: ${resultado}` : ''),
        cantidad: null,
        unidad: '',
        valor: r2(insumos),
        quien: '',
      });
    });
  }
  return ev.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.id.localeCompare(b.id, undefined, { numeric: true }));
};

export type EventoEquipo = Evento & { lote: string };
export const TEXTO_EVENTO = TEXTO_EV;

export const historialEquipo = (p: P, f: F, equipoId: number): EventoEquipo[] => {
  const todo: F = {
    ...f,
    propiedadId: '',
    desde: '0000-01-01',
    hasta: '9999-12-31',
    equipoId: String(equipoId),
    loteId: '',
    campanaId: '',
    labor: '',
    tipo: '',
    q: '',
  };
  const c = contexto(p, todo);
  return eventos(p, todo, c, { mantenimiento: true, campana: false }).map((e) => ({
    ...e,
    lote: c.codigoLote(e.loteId),
  }));
};

const campanaLotes = (p: P, f: F): Set<number> | null => {
  const camp = num(f.campanaId);
  if (camp == null) return null;
  const directos = new Set(p.e.lotesCampana.filter((x) => x.campanaId === camp).map((x) => x.loteId));
  const todos = new Set(directos);
  p.e.lotes.forEach((l) => l.padreId != null && directos.has(l.padreId) && todos.add(l.id));
  return todos;
};

const filtrosComunes = (p: P, f: F, c: Contexto, conCampana: boolean): (string | null)[] => {
  const campana = conCampana ? num(f.campanaId) : null;
  return [
    c.textoPropiedad,
    textoFiltro('Equipos', [...(idsDe(f.equipoId) ?? [])].map(c.codigoEquipo)),
    textoFiltro('Lotes', [...(idsDe(f.loteId) ?? [])].map(c.codigoLote)),
    campana != null ? `Campaña: ${p.e.campanas.find((x) => x.id === campana)?.nombre ?? ''}` : null,
    textoFiltro('Labor', valores(f.labor)),
    textoFiltro(
      'Concepto',
      valores(f.tipo).map((v) => TEXTO_EV[v as TipoEv]),
    ),
    f.q ? `Búsqueda: ${f.q}` : null,
  ];
};

const sumar = (ev: Evento[], tipo: TipoEv, campo: 'cantidad' | 'valor'): number =>
  r3(ev.filter((e) => e.tipo === tipo).reduce((t, e) => t + (e[campo] ?? 0), 0));

const fechaCortaYY = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a.slice(2)}`;
};

const textoConsumibles = (lista: Evento[]): string => {
  const g = new Map<string, { desc: string; unidad: string; cantidad: number }>();
  lista
    .filter((e) => e.tipo === 'consumible')
    .forEach((e) => {
      const k = `${e.desc}|${e.unidad}`;
      const x = g.get(k) ?? { desc: e.desc, unidad: e.unidad, cantidad: 0 };
      x.cantidad = r3(x.cantidad + (e.cantidad ?? 0));
      g.set(k, x);
    });
  return [...g.values()]
    .sort((a, b) => a.desc.localeCompare(b.desc, 'es'))
    .map((x) => `${x.desc}: ${cant(x.cantidad)} ${x.unidad}`.trim())
    .join('\n');
};

const textoMantenimientos = (lista: Evento[]): string =>
  lista
    .filter((e) => e.tipo === 'mantenimiento')
    .map((e) => `${fechaCortaYY(e.fecha)} · ${e.desc}`)
    .join('\n');

const TONO_EV: Record<string, 'aviso' | 'info' | 'ok' | 'neutro'> = {
  Consumible: 'aviso',
  Combustible: 'info',
  Mantenimiento: 'ok',
  Uso: 'neutro',
};

const columnasKardex = (costos: boolean, conEquipo: boolean): ColumnaReporte[] => [
  { titulo: 'Fecha', tipo: 'fecha' },
  ...(conEquipo ? [{ titulo: 'Equipo', peso: 1.5 }] : []),
  { titulo: 'Concepto', peso: 1.9, tonos: TONO_EV },
  { titulo: 'Ítem o trabajo', peso: 3.2, lineas: 2 },
  { titulo: 'Detalle', peso: 3.6, lineas: 3 },
  { titulo: 'Cantidad', tipo: 'decimal' },
  { titulo: 'Unidad', peso: 1.1 },
  { titulo: 'Lote y labor', peso: 2.4, lineas: 2 },
  { titulo: 'Quién', peso: 2.2 },
  ...(costos ? [{ titulo: 'Valor (Bs)', tipo: 'bs' as const }] : []),
];
const celdasKardex = (e: Evento, c: Contexto, conEquipo: boolean): FilaReporte['celdas'] => [
  e.fecha,
  ...(conEquipo ? [c.codigoEquipo(e.equipoId) || null] : []),
  TEXTO_EV[e.tipo],
  e.titulo || null,
  e.nota || null,
  e.cantidad != null && e.cantidad > 0 ? e.cantidad : null,
  e.unidad || null,
  unir(c.codigoLote(e.loteId), e.labor) || null,
  e.quien || null,
  ...(c.costos ? [e.valor || null] : []),
];

export const reporteHistorialEquipo = (p: P, f: F, equipoId: number, tipo: TipoEv | ''): ModeloReporte => {
  const todo: F = {
    ...f,
    propiedadId: '',
    desde: '0000-01-01',
    hasta: '9999-12-31',
    equipoId: String(equipoId),
    loteId: '',
    campanaId: '',
    labor: '',
    tipo: tipo || '',
    q: '',
  };
  const c = contexto(p, todo);
  const ev = eventos(p, todo, c, { mantenimiento: true, campana: false });
  const q = c.equipos.get(equipoId);
  const nombre = q ? `${q.codigo} · ${q.nombre}` : 'Equipo';
  const columnas = columnasKardex(c.costos, false);
  const filas: FilaReporte[] = ev.map((e) => ({ id: e.id, celdas: celdasKardex(e, c, false) }));
  const horas = r3(ev.filter((e) => e.tipo === 'uso').reduce((t, e) => t + (e.cantidad ?? 0), 0));
  const fechas = ev.map((e) => e.fecha.slice(0, 10)).sort();
  return {
    titulo: `Historial · ${nombre}`,
    periodo: fechas.length ? `${fechaDMA(fechas[0])} – ${fechaDMA(fechas[fechas.length - 1])}` : 'Sin movimientos',
    filtros: [tipo ? `Concepto: ${TEXTO_EV[tipo]}` : ''].filter(Boolean),
    resumen: [
      { etiqueta: 'Combustible', valor: litrosTexto(sumar(ev, 'combustible', 'cantidad')) },
      { etiqueta: q?.tipoMedidor === 'km' ? 'Recorrido (km)' : 'Uso (h)', valor: cant(horas) },
      ...(c.costos ? [{ etiqueta: 'Costo total', valor: bsTexto(r2(ev.reduce((t, e) => t + e.valor, 0))) }] : []),
    ],
    columnas,
    filas,
    totales: totalesDe(columnas.length, filas, c.costos ? [columnas.length - 1] : []),
    archivo: `historial_${(q?.codigo ?? 'equipo').replace(/[^\w-]+/g, '')}${tipo ? `_${tipo}` : ''}`,
  };
};

export const reporteEquipos = (p: P, f: F): ModeloReporte => {
  const c = contexto(p, f);
  const ev = eventos(p, f, c, { mantenimiento: true, campana: false }).filter((e) => e.equipoId != null);
  const detalle = f.vista === 'detalle';
  const archivo = nombreArchivo(detalle ? 'equipos-detalle' : 'equipos-resumen', f);
  const resumenEv: ModeloReporte['resumen'] = [
    { etiqueta: 'Combustible', valor: litrosTexto(sumar(ev, 'combustible', 'cantidad')) },
    ...(c.costos ? [{ etiqueta: 'Costo total', valor: bsTexto(r2(ev.reduce((t, e) => t + e.valor, 0))) }] : []),
  ];
  const titulo = detalle ? 'Por equipo · Detalle' : 'Por equipo · Resumen';

  if (detalle) {
    const columnas = columnasKardex(c.costos, true);
    const orden = [...ev].sort((a, b) =>
      c.codigoEquipo(a.equipoId).localeCompare(c.codigoEquipo(b.equipoId), 'es', { numeric: true }),
    );
    const filas: FilaReporte[] = orden.map((e) => ({ id: e.id, celdas: celdasKardex(e, c, true) }));
    return {
      titulo,
      periodo: periodoTexto(f),
      filtros: filtrosComunes(p, f, c, false).filter(Boolean) as string[],
      resumen: resumenEv,
      columnas,
      filas,
      totales: totalesDe(columnas.length, filas, c.costos ? [columnas.length - 1] : []),
      archivo,
    };
  }

  const equipos = p.e.equipos
    .filter((q) => c.enAlcance(q.propiedadId) && cumple(idsDe(f.equipoId), q.id))
    .sort((a, b) => a.codigo.localeCompare(b.codigo, 'es', { numeric: true }));
  const columnas: ColumnaReporte[] = [
    { titulo: 'Equipo', peso: 3.4 },
    { titulo: 'Combustible (L)', tipo: 'decimal' },
    { titulo: 'Rendimiento', peso: 1.8 },
    { titulo: 'Consumibles', peso: 3.4, lineas: 8 },
    { titulo: 'Mantenimientos', peso: 5.2, lineas: 8 },
    ...(c.costos
      ? [
          { titulo: 'Consumibles (Bs)', tipo: 'bs' as const },
          { titulo: 'Combustible (Bs)', tipo: 'bs' as const },
          { titulo: 'Mantenim. (Bs)', tipo: 'bs' as const },
          { titulo: 'Total (Bs)', tipo: 'bs' as const },
        ]
      : []),
  ];
  const acotado = !!(f.tipo || f.labor || f.q.trim());
  const filas: FilaReporte[] = equipos
    .filter((q) => !acotado || ev.some((e) => e.equipoId === q.id))
    .map((q) => {
      const mios = ev.filter((e) => e.equipoId === q.id);
      const cargas = p.e.cargas.filter((g) => g.equipoId === q.id && dentro(f, g.fecha));
      let lit = 0;
      let rec = 0;
      cargas.forEach((g) => {
        const t = tramoCarga(p.e, g);
        if (t) {
          lit += t.litros;
          rec += t.recorrido;
        }
      });
      const rend =
        rec > 0
          ? `${cant(q.tipoMedidor === 'horas' ? lit / rec : (lit / rec) * 100)} ${q.tipoMedidor === 'horas' ? 'L/h' : 'L/100 km'}`
          : null;
      const consBs = sumar(mios, 'consumible', 'valor');
      const combBs = sumar(mios, 'combustible', 'valor');
      const mantBs = sumar(mios, 'mantenimiento', 'valor');
      return {
        id: String(q.id),
        celdas: [
          `${q.codigo} · ${q.nombre}`,
          sumar(mios, 'combustible', 'cantidad') || null,
          rend,
          textoConsumibles(mios) || null,
          textoMantenimientos(mios) || null,
          ...(c.costos ? [consBs || null, combBs || null, mantBs || null, r2(consBs + combBs + mantBs) || null] : []),
        ],
      };
    });
  return {
    titulo,
    periodo: periodoTexto(f),
    filtros: filtrosComunes(p, f, c, false).filter(Boolean) as string[],
    resumen: [{ etiqueta: 'Equipos', valor: String(filas.length) }, ...resumenEv],
    columnas,
    filas,
    totales: totalesDe(columnas.length, filas, [1, ...(c.costos ? [5, 6, 7, 8] : [])]),
    archivo,
  };
};

export const reporteLotes = (p: P, f: F): ModeloReporte => {
  const c = contexto(p, f);
  const ev = eventos(p, f, c, { mantenimiento: false, campana: true }).filter(
    (e) => e.loteId != null && e.tipo !== 'uso',
  );
  const vista = f.vista || 'resumen';
  const archivo = nombreArchivo(`lotes-${vista}`, f);
  const campanaIds = campanaLotes(p, f);
  const lotes = ordenarLotes(
    p.e.lotes.filter(
      (l) => c.enAlcance(l.propiedadId) && cumple(idsDe(f.loteId), l.id) && (!campanaIds || campanaIds.has(l.id)),
    ),
  );
  const costoTotal = r2(ev.reduce((t, e) => t + e.valor, 0));
  const resumenEv: ModeloReporte['resumen'] = [
    { etiqueta: 'Combustible', valor: litrosTexto(sumar(ev, 'combustible', 'cantidad')) },
    ...(c.costos ? [{ etiqueta: 'Costo total', valor: bsTexto(costoTotal) }] : []),
  ];
  const base = {
    periodo: periodoTexto(f),
    filtros: filtrosComunes(p, f, c, true).filter(Boolean) as string[],
    archivo,
  };

  if (vista === 'detalle') {
    const columnas: ColumnaReporte[] = [
      { titulo: 'Fecha', tipo: 'fecha' },
      { titulo: 'Lote', peso: 1.2 },
      { titulo: 'Concepto', peso: 1.6 },
      { titulo: 'Labor', peso: 2 },
      { titulo: 'Equipo', peso: 1.6 },
      { titulo: 'Descripción', peso: 4.4, lineas: 3 },
      { titulo: 'Cantidad', tipo: 'decimal' },
      { titulo: 'Unidad', peso: 1 },
      ...(c.costos ? [{ titulo: 'Valor', tipo: 'bs' as const }] : []),
      { titulo: 'Quién', peso: 2.4 },
    ];
    const filas: FilaReporte[] = ev.map((e) => ({
      id: e.id,
      celdas: [
        e.fecha,
        c.codigoLote(e.loteId),
        TEXTO_EV[e.tipo],
        e.labor || null,
        c.codigoEquipo(e.equipoId) || null,
        e.desc,
        e.cantidad,
        e.unidad || null,
        ...(c.costos ? [e.valor || null] : []),
        e.quien || null,
      ],
    }));
    return {
      ...base,
      titulo: 'Por lote · Detalle',
      resumen: resumenEv,
      columnas,
      filas,
      totales: totalesDe(columnas.length, filas, c.costos ? [8] : []),
    };
  }

  if (vista === 'labor') {
    const grupos = new Map<string, Evento[]>();
    ev.forEach((e) => {
      const k = e.labor.trim() || 'Sin labor';
      grupos.set(k, [...(grupos.get(k) ?? []), e]);
    });
    const columnas: ColumnaReporte[] = [
      { titulo: 'Labor', peso: 3 },
      { titulo: 'Lotes', tipo: 'entero' },
      { titulo: 'Consumibles', peso: 4, lineas: 8 },
      { titulo: 'Combustible (L)', tipo: 'decimal' },
      ...(c.costos
        ? [
            { titulo: 'Consumibles (Bs)', tipo: 'bs' as const },
            { titulo: 'Combustible (Bs)', tipo: 'bs' as const },
            { titulo: 'Total (Bs)', tipo: 'bs' as const },
          ]
        : []),
    ];
    const filas: FilaReporte[] = [...grupos.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], 'es'))
      .map(([labor, lista]) => {
        const cb = sumar(lista, 'consumible', 'valor');
        const fb = sumar(lista, 'combustible', 'valor');
        return {
          id: labor,
          celdas: [
            labor,
            new Set(lista.map((e) => e.loteId)).size,
            textoConsumibles(lista) || null,
            sumar(lista, 'combustible', 'cantidad') || null,
            ...(c.costos ? [cb || null, fb || null, r2(cb + fb) || null] : []),
          ],
        };
      });
    return {
      ...base,
      titulo: 'Por lote · Por labor',
      resumen: [{ etiqueta: 'Labores', valor: String(filas.length) }, ...resumenEv],
      columnas,
      filas,
      totales: totalesDe(columnas.length, filas, [3, ...(c.costos ? [4, 5, 6] : [])]),
    };
  }

  const columnas: ColumnaReporte[] = [
    { titulo: 'Lote', peso: 1.6 },
    { titulo: 'Propiedad', peso: 2 },
    { titulo: 'Superficie (ha)', tipo: 'decimal' },
    { titulo: 'Consumibles', peso: 4, lineas: 8 },
    { titulo: 'Combustible (L)', tipo: 'decimal' },
    ...(c.costos
      ? [
          { titulo: 'Consumibles (Bs)', tipo: 'bs' as const },
          { titulo: 'Combustible (Bs)', tipo: 'bs' as const },
          { titulo: 'Total (Bs)', tipo: 'bs' as const },
          { titulo: 'Bs por ha', tipo: 'bs' as const },
        ]
      : []),
  ];
  const filas: FilaReporte[] = lotes.map((l) => {
    const mios = ev.filter((e) => e.loteId === l.id);
    const cb = sumar(mios, 'consumible', 'valor');
    const fb = sumar(mios, 'combustible', 'valor');
    const total = r2(cb + fb);
    return {
      id: String(l.id),
      celdas: [
        l.padreId != null ? `   ${l.codigo}` : l.codigo,
        c.propiedadDe(l.propiedadId),
        l.superficieHa || null,
        textoConsumibles(mios) || null,
        sumar(mios, 'combustible', 'cantidad') || null,
        ...(c.costos
          ? [cb || null, fb || null, total || null, l.superficieHa > 0 && total > 0 ? r2(total / l.superficieHa) : null]
          : []),
      ],
    };
  });
  return {
    ...base,
    titulo: 'Por lote · Resumen',
    resumen: [{ etiqueta: 'Lotes', valor: String(filas.length) }, ...resumenEv],
    columnas,
    filas,
    totales: totalesDe(columnas.length, filas, [4, ...(c.costos ? [5, 6, 7] : [])]),
  };
};
