import type { DatosPropiedades } from '../../../services/propiedades/usePropiedades';
import { esCombustible, esTanque, estadoTareas } from '../../../services/propiedades/store';
import { hoyISO } from '../../../utils/fecha';
import { resumenItems, type ResumenItem } from '../dominio/calculos';

const MS_DIA = 86400000;
const nDia = (iso: string): number => Math.floor(Date.parse(iso.slice(0, 10)) / MS_DIA);

interface Ev {
  fecha: string;
  v: number;
}

const serie = (ev: Ev[], hoy: number, n: number): number[] => {
  const s: number[] = Array(n).fill(0);
  ev.forEach((x) => {
    const k = n - 1 - (hoy - nDia(x.fecha));
    if (k >= 0 && k < n) s[k] += x.v;
  });
  return s;
};

const sumar = (a: number[]) => a.reduce((t, x) => t + x, 0);

export interface Medida {
  valor: number;
  previo: number;
  cambio: number | null;
  dias: number[];
}

const medida = (ev: Ev[], hoy: number, periodo: number): Medida => {
  const s = serie(ev, hoy, periodo * 2);
  const dias = s.slice(periodo);
  const valor = sumar(dias);
  const previo = sumar(s.slice(0, periodo));
  return { valor, previo, cambio: previo > 0 ? ((valor - previo) / previo) * 100 : null, dias };
};

const diaria = (ev: Ev[], hoy: number, n = 14): Medida => {
  const s = serie(ev, hoy, n);
  const valor = s[n - 1];
  const previo = s[n - 2];
  return { valor, previo, cambio: previo > 0 ? ((valor - previo) / previo) * 100 : null, dias: s };
};

export interface Rendimiento {
  lh: number | null;
  previo: number | null;
  cambio: number | null;
  horas: number;
  litros: number;
  dias: number[];
}

export interface Indicador {
  clave: string;
  etiqueta: string;
  ok: number;
  total: number;
  detalle: string;
}

export interface TanqueStat {
  id: number;
  nombre: string;
  propiedad: string;
  litros: number;
  capacidad: number | null;
  nivel: number | null;
}

export interface CeldaCalor {
  fecha: string;
  n: number;
  futuro: boolean;
}

export interface Estadisticas {
  hoy: string;
  salud: { puntaje: number | null; indicadores: Indicador[] };
  litros: Medida;
  litrosDia: Medida;
  salidasDia: Medida;
  rendimiento: Rendimiento;
  salidas: Medida;
  jornadas: Medida;
  horas: Medida;
  entradas: Medida;
  litrosSemanales: number[];
  tanques: TanqueStat[];
  consumidores: { id: number; nombre: string; litros: number }[];
  inventario: {
    total: number;
    ok: number;
    bajo: number;
    sin: number;
    porReponer: (ResumenItem & { cobertura: number })[];
  };
  flota: {
    operativo: number;
    mantenimiento: number;
    fueraServicio: number;
    total: number;
    tareasAlDia: number;
    tareasProximas: number;
    tareasVencidas: number;
    tareasSinHistorial: number;
  };
  campo: {
    campana: string | null;
    totalHa: number;
    porCultivo: { nombre: string; ha: number; lotes: number }[];
    sinCultivo: { ha: number; lotes: number };
  };
  incidentes: { dano: number; perdida: number; robo: number; total: number };
  calor: CeldaCalor[][];
  actividadTotal: number;
}

export const calcularEstadisticas = (p: DatosPropiedades, periodo: number): Estadisticas => {
  const e = p.e;
  const hoyIso = hoyISO();
  const hoy = nDia(hoyIso);

  const depIds = new Set(p.depositosAlcance.map((d) => d.id));
  const equipos = e.equipos.filter((q) => p.enAlcance(q.propiedadId) && q.estado !== 'baja');
  const eqIds = new Set(equipos.map((q) => q.id));
  const medidorHoras = new Set(equipos.filter((q) => q.tipoMedidor === 'horas').map((q) => q.id));

  const salidas = e.salidas.filter((s) => s.estado === 'emitida' && depIds.has(s.depositoId));
  const entradas = e.entradas.filter((x) => depIds.has(x.depositoId));
  const traspasos = e.traspasos.filter((t) => depIds.has(t.origenId) || depIds.has(t.destinoId));
  const cargas = e.cargas.filter((c) => depIds.has(c.depositoId));
  const bitacora = e.bitacora.filter((b) => eqIds.has(b.equipoId));
  const mants = e.mantenimientos.filter((m) => eqIds.has(m.equipoId));

  const litros = medida(
    cargas.map((c) => ({ fecha: c.fecha, v: c.litros })),
    hoy,
    periodo,
  );
  const salidasM = medida(
    salidas.map((s) => ({ fecha: s.fecha, v: 1 })),
    hoy,
    periodo,
  );
  const entradasM = medida(
    entradas.map((x) => ({ fecha: x.fecha, v: 1 })),
    hoy,
    periodo,
  );
  const jornadas = medida(
    bitacora.map((b) => ({ fecha: b.fecha, v: 1 })),
    hoy,
    periodo,
  );
  const horas = medida(
    bitacora
      .filter((b) => medidorHoras.has(b.equipoId))
      .map((b) => ({ fecha: b.fecha, v: Math.max(0, b.lecturaFinal - b.lecturaInicial) })),
    hoy,
    periodo,
  );

  const litrosDia = diaria(
    cargas.map((c) => ({ fecha: c.fecha, v: c.litros })),
    hoy,
  );
  const salidasDia = diaria(
    salidas.map((x) => ({ fecha: x.fecha, v: 1 })),
    hoy,
  );

  const litrosEquipos = medida(
    cargas.filter((c) => medidorHoras.has(c.equipoId)).map((c) => ({ fecha: c.fecha, v: c.litros })),
    hoy,
    periodo,
  );
  const lh = (l: number, h: number) => (h > 0 ? l / h : null);
  const lhAhora = lh(litrosEquipos.valor, horas.valor);
  const lhAntes = lh(litrosEquipos.previo, horas.previo);
  const rendimiento: Rendimiento = {
    lh: lhAhora,
    previo: lhAntes,
    cambio: lhAhora !== null && lhAntes !== null && lhAntes > 0 ? ((lhAhora - lhAntes) / lhAntes) * 100 : null,
    horas: horas.valor,
    litros: litrosEquipos.valor,
    dias: horas.dias,
  };

  const sLit = serie(
    cargas.map((c) => ({ fecha: c.fecha, v: c.litros })),
    hoy,
    56,
  );
  const litrosSemanales = Array.from({ length: 8 }, (_, i) => sumar(sLit.slice(i * 7, i * 7 + 7)));

  const combustibles = e.items.filter((i) => esCombustible(e, i));
  const tanques: TanqueStat[] = p.depositosAlcance
    .filter((d) => esTanque(e, d))
    .map((d) => {
      const l = combustibles.reduce((s, i) => s + p.stockDe(d.id, i.id), 0);
      return {
        id: d.id,
        nombre: d.nombre,
        propiedad: p.propiedad(d.propiedadId),
        litros: l,
        capacidad: d.capacidadL,
        nivel: d.capacidadL ? Math.max(0, Math.min(1, l / d.capacidadL)) : null,
      };
    });

  const desde = hoy - periodo;
  const porEquipo = new Map<number, number>();
  cargas.forEach((c) => {
    if (nDia(c.fecha) > desde) porEquipo.set(c.equipoId, (porEquipo.get(c.equipoId) ?? 0) + c.litros);
  });
  const consumidores = [...porEquipo.entries()]
    .map(([id, l]) => ({ id, nombre: e.equipos.find((q) => q.id === id)?.nombre ?? '—', litros: l }))
    .sort((a, b) => b.litros - a.litros)
    .slice(0, 5);

  const resumen = resumenItems(p);
  const sin = resumen.filter((r) => r.sin).length;
  const bajo = resumen.filter((r) => r.bajo).length;
  const porReponer = resumen
    .filter((r) => r.bajo || r.sin)
    .map((r) => ({
      ...r,
      cobertura: r.item.stockMinimo > 0 ? Math.max(0, Math.min(1, r.total / r.item.stockMinimo)) : 0,
    }))
    .sort((a, b) => a.cobertura - b.cobertura);

  const tareas = equipos.flatMap((q) => estadoTareas(e, q));
  const flota = {
    operativo: equipos.filter((q) => q.estado === 'operativo').length,
    mantenimiento: equipos.filter((q) => q.estado === 'mantenimiento').length,
    fueraServicio: equipos.filter((q) => q.estado === 'fuera_servicio').length,
    total: equipos.length,
    tareasAlDia: tareas.filter((t) => t.estado === 'al_dia').length,
    tareasProximas: tareas.filter((t) => t.estado === 'proxima').length,
    tareasVencidas: tareas.filter((t) => t.estado === 'vencida').length,
    tareasSinHistorial: tareas.filter((t) => t.estado === 'sin_historial').length,
  };

  const hace90 = hoy - 90;

  const abierta =
    e.campanas.filter((c) => c.estado === 'abierta').sort((a, b) => b.inicio.localeCompare(a.inicio))[0] ?? null;
  const lotes = e.lotes.filter(
    (l) => l.activo && p.enAlcance(l.propiedadId) && !e.lotes.some((h) => h.padreId === l.id),
  );
  const porCultivoMap = new Map<string, { ha: number; lotes: number }>();
  const conCultivo = new Set<number>();
  if (abierta) {
    e.lotesCampana
      .filter((x) => x.campanaId === abierta.id)
      .forEach((x) => {
        const l = lotes.find((q) => q.id === x.loteId);
        if (!l) return;
        conCultivo.add(l.id);
        const nombre = p.lista(x.cultivoId);
        const a = porCultivoMap.get(nombre) ?? { ha: 0, lotes: 0 };
        porCultivoMap.set(nombre, { ha: a.ha + l.superficieHa, lotes: a.lotes + 1 });
      });
  }
  const sinCult = lotes.filter((l) => !conCultivo.has(l.id));
  const porCultivo = [...porCultivoMap.entries()].map(([nombre, v]) => ({ nombre, ...v })).sort((a, b) => b.ha - a.ha);
  const campo = {
    campana: abierta?.nombre ?? null,
    totalHa: lotes.reduce((s, l) => s + l.superficieHa, 0),
    porCultivo,
    sinCultivo: { ha: sinCult.reduce((s, l) => s + l.superficieHa, 0), lotes: sinCult.length },
  };

  const inc = e.incidentes.filter((i) => depIds.has(i.depositoId) && nDia(i.fecha) > hace90);
  const incidentes = {
    dano: inc.filter((i) => i.tipo === 'dano').length,
    perdida: inc.filter((i) => i.tipo === 'perdida').length,
    robo: inc.filter((i) => i.tipo === 'robo').length,
    total: inc.length,
  };

  const todos: string[] = [...salidas, ...entradas, ...traspasos, ...cargas, ...bitacora, ...mants].map((x) => x.fecha);
  const porDia = new Map<number, number>();
  todos.forEach((f) => porDia.set(nDia(f), (porDia.get(nDia(f)) ?? 0) + 1));
  const dow = (new Date(`${hoyIso}T00:00:00`).getDay() + 6) % 7;
  const primero = hoy - dow - 77;
  const calor: CeldaCalor[][] = Array.from({ length: 12 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const dia = primero + w * 7 + d;
      return { fecha: new Date(dia * MS_DIA).toISOString().slice(0, 10), n: porDia.get(dia) ?? 0, futuro: dia > hoy };
    }),
  );
  const actividadTotal = calor.flat().reduce((s, c) => s + c.n, 0);

  const conSuficiente = resumen.length - sin - bajo;
  const tareasEvaluadas = flota.tareasAlDia + flota.tareasProximas + flota.tareasVencidas;
  const tanquesConCap = tanques.filter((t) => t.nivel !== null);
  const tanquesOk = tanquesConCap.filter((t) => (t.nivel ?? 0) >= 0.2).length;
  const indicadores: Indicador[] = [
    {
      clave: 'inventario',
      etiqueta: 'Inventario',
      ok: conSuficiente,
      total: resumen.length,
      detalle: `${conSuficiente} de ${resumen.length} ítems con stock suficiente`,
    },
    {
      clave: 'mantenimiento',
      etiqueta: 'Mantenimiento',
      ok: flota.tareasAlDia + flota.tareasProximas,
      total: tareasEvaluadas,
      detalle: `${flota.tareasAlDia + flota.tareasProximas} de ${tareasEvaluadas} tareas al día`,
    },
    {
      clave: 'equipos',
      etiqueta: 'Equipos',
      ok: flota.operativo,
      total: flota.total,
      detalle: `${flota.operativo} de ${flota.total} equipos operativos`,
    },
    {
      clave: 'combustible',
      etiqueta: 'Tanques',
      ok: tanquesOk,
      total: tanquesConCap.length,
      detalle: `${tanquesOk} de ${tanquesConCap.length} tanques sobre el 20 %`,
    },
  ];
  const conDatos = indicadores.filter((i) => i.total > 0);
  const puntaje = conDatos.length
    ? Math.round((conDatos.reduce((s, i) => s + i.ok / i.total, 0) / conDatos.length) * 100)
    : null;

  return {
    hoy: hoyIso,
    salud: { puntaje, indicadores },
    litros,
    litrosDia,
    salidasDia,
    rendimiento,
    salidas: salidasM,
    jornadas,
    horas,
    entradas: entradasM,
    litrosSemanales,
    tanques,
    consumidores,
    inventario: { total: resumen.length, ok: conSuficiente, bajo, sin, porReponer },
    flota,
    campo,
    incidentes,
    calor,
    actividadTotal,
  };
};
