import type { Equipo, EstadoPropiedades, MantenimientoEquipo, PlanTarea } from '../types';

export const TOLERANCIA = 0.1;
export const TOLERANCIA_FUERTE = 0.25;

export type Veredicto = 'a_tiempo' | 'temprano' | 'tarde' | 'primera';

export interface ResultadoTarea {
  veredicto: Veredicto;
  fuerte: boolean;
  razon: number | null;
  hecho: number | null;
  cada: number | null;
  unidad: string;
}

interface Punto {
  fecha: string | null;
  lectura: number | null;
}

const dias = (desde: string, hasta: string) =>
  Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 86400000);

export const evaluarTarea = (
  tarea: PlanTarea,
  anterior: Punto | null,
  fecha: string,
  lectura: number | null,
  unMedidor: string,
): ResultadoTarea => {
  const base = { fuerte: false, razon: null, hecho: null, cada: null, unidad: unMedidor };
  if (!anterior) return { ...base, veredicto: 'primera' };
  const medidas: { razon: number; hecho: number; cada: number; unidad: string }[] = [];
  if (tarea.cadaValor && lectura != null && anterior.lectura != null) {
    const h = lectura - anterior.lectura;
    medidas.push({ razon: h / tarea.cadaValor, hecho: h, cada: tarea.cadaValor, unidad: unMedidor });
  }
  if (tarea.cadaDias && anterior.fecha) {
    const d = dias(anterior.fecha, fecha);
    medidas.push({ razon: d / tarea.cadaDias, hecho: d, cada: tarea.cadaDias, unidad: 'd' });
  }
  const m = medidas.sort((a, b) => b.razon - a.razon)[0];
  if (!m) return { ...base, veredicto: 'primera' };
  const veredicto: Veredicto = m.razon > 1 + TOLERANCIA ? 'tarde' : m.razon < 1 - TOLERANCIA ? 'temprano' : 'a_tiempo';
  const fuerte = veredicto !== 'a_tiempo' && Math.abs(m.razon - 1) > TOLERANCIA_FUERTE;
  return { ...base, veredicto, fuerte, razon: m.razon, hecho: m.hecho, cada: m.cada, unidad: m.unidad };
};

export interface RegistroTarea {
  mant: MantenimientoEquipo;
  resultado: ResultadoTarea;
}

export interface HistorialTarea {
  tarea: PlanTarea;
  registros: RegistroTarea[];
  inicial: Punto | null;
  tarde: number;
  temprano: number;
  aTiempo: number;
}

export const fueraDeTiempo = (h: { tarde: number; temprano: number }) => h.tarde + h.temprano;

export const historialDeTarea = (e: EstadoPropiedades, q: Equipo, t: PlanTarea): HistorialTarea => {
  const unidad = q.tipoMedidor === 'km' ? 'km' : 'h';
  const lista = e.mantenimientos
    .filter((m) => m.equipoId === q.id && m.tareaIds.includes(t.id))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id);
  const inicial: Punto | null =
    t.ultimaFecha || t.ultimaLectura != null ? { fecha: t.ultimaFecha, lectura: t.ultimaLectura } : null;
  const registros: RegistroTarea[] = lista.map((m, i) => {
    const previo = i > 0 ? lista[i - 1] : null;
    const punto: Punto | null = previo ? { fecha: previo.fecha, lectura: previo.lectura } : inicial;
    return { mant: m, resultado: evaluarTarea(t, punto, m.fecha, m.lectura, unidad) };
  });
  const cuenta = (v: Veredicto) => registros.filter((r) => r.resultado.veredicto === v).length;
  return {
    tarea: t,
    registros: registros.reverse(),
    inicial,
    tarde: cuenta('tarde'),
    temprano: cuenta('temprano'),
    aTiempo: cuenta('a_tiempo'),
  };
};

export const historialTareas = (e: EstadoPropiedades, q: Equipo): HistorialTarea[] =>
  e.planTareas
    .filter((t) => t.equipoId === q.id)
    .map((t) => historialDeTarea(e, q, t))
    .filter((h) => h.tarea.activo || h.registros.length > 0);

export const trabajosSueltos = (e: EstadoPropiedades, q: Equipo): MantenimientoEquipo[] =>
  e.mantenimientos
    .filter((m) => m.equipoId === q.id && m.tareaIds.length === 0)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);

export interface ResumenHistorial {
  aTiempo: number;
  tarde: number;
  temprano: number;
  fuerte: boolean;
}

const resumir = (hs: HistorialTarea[], desde?: string): ResumenHistorial => {
  const r: ResumenHistorial = { aTiempo: 0, tarde: 0, temprano: 0, fuerte: false };
  hs.forEach((h) =>
    h.registros.forEach((x) => {
      if (desde && x.mant.fecha < desde) return;
      const v = x.resultado.veredicto;
      if (v === 'a_tiempo') r.aTiempo++;
      if (v === 'tarde') r.tarde++;
      if (v === 'temprano') r.temprano++;
      if ((v === 'tarde' || v === 'temprano') && x.resultado.fuerte) r.fuerte = true;
    }),
  );
  return r;
};

export const resumenEquipo = (e: EstadoPropiedades, q: Equipo, desde?: string): ResumenHistorial =>
  resumir(historialTareas(e, q), desde);

export interface AvisoTiempo {
  equipo: Equipo;
  tarea: string;
  fecha: string;
  resultado: ResultadoTarea;
}

export const avisosFueraDeTiempo = (e: EstadoPropiedades, equipos: Equipo[], desde: string): AvisoTiempo[] => {
  const avisos: AvisoTiempo[] = [];
  equipos.forEach((q) =>
    historialTareas(e, q).forEach((h) =>
      h.registros.forEach((x) => {
        if (x.mant.fecha >= desde && (x.resultado.veredicto === 'tarde' || x.resultado.veredicto === 'temprano'))
          avisos.push({ equipo: q, tarea: h.tarea.nombre, fecha: x.mant.fecha, resultado: x.resultado });
      }),
    ),
  );
  return avisos.sort((a, b) => b.fecha.localeCompare(a.fecha));
};

export const resultadosDeMantenimiento = (
  e: EstadoPropiedades,
  q: Equipo,
  m: MantenimientoEquipo,
): { nombre: string; resultado: ResultadoTarea }[] =>
  m.tareaIds
    .map((id) => e.planTareas.find((t) => t.id === id))
    .filter((t): t is PlanTarea => !!t)
    .map((t) => ({
      nombre: t.nombre,
      resultado: historialDeTarea(e, q, t).registros.find((r) => r.mant.id === m.id)!.resultado,
    }));

const pct = (r: number) => `${r > 1 ? '+' : '−'}${Math.round(Math.abs(r - 1) * 100)} %`;

export const etiquetaResultado = (r: ResultadoTarea): string => {
  if (r.veredicto === 'primera') return 'Primera vez';
  if (r.veredicto === 'a_tiempo') return 'A tiempo';
  const nombre = r.veredicto === 'tarde' ? (r.fuerte ? 'Muy tarde' : 'Tarde') : r.fuerte ? 'Muy temprano' : 'Temprano';
  return `${nombre} ${pct(r.razon ?? 1)}`;
};

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 2 });

export const detalleResultado = (r: ResultadoTarea): string | null =>
  r.hecho == null || r.cada == null
    ? null
    : `${num(r.hecho)} ${r.unidad === 'd' ? 'días' : r.unidad} de ${num(r.cada)} ${r.unidad === 'd' ? 'días' : r.unidad}`;
