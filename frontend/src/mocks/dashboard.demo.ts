import type { AlertaDashboard, DashboardVehiculos, FiltroDashboard } from '../components/vehiculos/dashboard/types';
import { hoyISO } from '../components/vehiculos/dashboard/periodos';

/**
 * Datos de ejemplo del Dashboard de Vehículos (MODO_DEMO).
 * Se generan ingresos al taller de los últimos ~20 meses con una semilla fija (siempre los mismos),
 * y se calculan igual que en el backend, así los filtros de período y camioneta funcionan de verdad.
 */
const VEHICULOS = [
  { id: 1, placa: '2845-KLM', nombre: 'Toyota Hilux 4x4', situacion: 'EN_PRESTAMO', peso: 1.0 },
  { id: 2, placa: '1987-BCD', nombre: 'Nissan Frontier', situacion: 'DISPONIBLE', peso: 0.8 },
  { id: 3, placa: '3320-XYZ', nombre: 'Mitsubishi L200', situacion: 'EN_TALLER', peso: 1.5 },
  { id: 4, placa: '4410-PRT', nombre: 'Toyota Land Cruiser', situacion: 'DISPONIBLE', peso: 0.5 },
  { id: 6, placa: '5120-ABC', nombre: 'Toyota Hilux SR', situacion: 'ASIGNADO', peso: 1.1 },
  { id: 7, placa: '6234-DEF', nombre: 'Ford Ranger XLT', situacion: 'ASIGNADO', peso: 0.7 },
  { id: 8, placa: '7345-GHI', nombre: 'Toyota Hilux Doble Cabina', situacion: 'EN_TALLER', peso: 1.8 },
  { id: 9, placa: '8456-JKL', nombre: 'Suzuki Vitara', situacion: 'DISPONIBLE', peso: 0.6 },
];
const TALLERES = ['Taller Mecánico Central', 'Taller Frenos y Más', 'AutoServicio Oriente', 'Lubricentro Santa Cruz'];

interface Evento { activo_id: number; taller: string; inicio: string; fin: string | null; monto: number | null; validacion: 'PENDIENTE' | 'VALIDADO' }

// Generador pseudoaleatorio con semilla (mulberry32)
const semilla = (a: number) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const DIA = 86400000;
const ms = (f: string) => Date.parse(`${f}T00:00:00Z`);
const iso = (n: number) => new Date(n).toISOString().slice(0, 10);

const generar = (): Evento[] => {
  const rnd = semilla(20261120);
  const hoy = ms(hoyISO());
  const eventos: Evento[] = [];
  for (const v of VEHICULOS) {
    let t = hoy - 620 * DIA + Math.floor(rnd() * 40) * DIA;
    while (t < hoy - 2 * DIA) {
      const dur = 1 + Math.floor(rnd() * 4 * v.peso);
      const fin = t + dur * DIA;
      const abierto = fin > hoy;
      const reparacion = rnd() < 0.3;
      const base = reparacion ? 1800 + rnd() * 3800 : 450 + rnd() * 900;
      const sinFactura = !abierto && rnd() < 0.08;
      eventos.push({
        activo_id: v.id,
        taller: TALLERES[Math.floor(rnd() * (reparacion ? 2 : TALLERES.length))],
        inicio: iso(t),
        fin: abierto ? null : iso(fin),
        monto: abierto || sinFactura ? null : Math.round(base * (0.8 + v.peso * 0.3) * 100) / 100,
        validacion: fin < hoy - 20 * DIA || rnd() < 0.5 ? 'VALIDADO' : 'PENDIENTE',
      });
      t += (Math.round(38 + rnd() * 55 / v.peso) + dur) * DIA;
    }
  }
  // Los vehículos "en taller" hoy tienen un ingreso abierto
  for (const v of VEHICULOS.filter((x) => x.situacion === 'EN_TALLER')) {
    let i = eventos.length - 1;
    while (i > 0 && eventos[i].activo_id !== v.id) i--;
    const ini = iso(hoy - (2 + Math.floor(rnd() * 3)) * DIA);
    eventos[i] = { activo_id: v.id, taller: TALLERES[0], inicio: ini, fin: null, monto: null, validacion: 'PENDIENTE' };
  }
  return eventos;
};

const EVENTOS = generar();

const ALERTAS: AlertaDashboard[] = [
  { activo_id: 1, placa: '2845-KLM', vehiculo: 'Toyota Hilux 4x4', tipo: 'KILOMETRAJE', titulo: 'Cambio de aceite: toca por kilometraje', detalle: 'Lleva 5.340 km desde el último (cada 5.000 km)' },
  { activo_id: 6, placa: '5120-ABC', vehiculo: 'Toyota Hilux SR', tipo: 'KILOMETRAJE', titulo: 'Rotación de llantas: toca por kilometraje', detalle: 'Lleva 10.120 km desde el último (cada 10.000 km)' },
  { activo_id: 3, placa: '3320-XYZ', vehiculo: 'Mitsubishi L200', tipo: 'SERVICIO_REPETIDO', titulo: 'Frenos: se repite', detalle: 'Reportado por Ana Pérez' },
  { activo_id: 7, placa: '6234-DEF', vehiculo: 'Ford Ranger XLT', tipo: 'KILOMETRAJE', titulo: 'Alineación y balanceo: toca por kilometraje', detalle: 'Lleva 8.460 km desde el último (cada 8.000 km)' },
];

const redondear = (n: number) => Math.round(n * 100) / 100;

const meses = (desde: string, hasta: string): string[] => {
  const out: string[] = [];
  let [y, m] = desde.slice(0, 7).split('-').map(Number);
  const [yf, mf] = hasta.slice(0, 7).split('-').map(Number);
  while (y < yf || (y === yf && m <= mf)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    if (++m > 12) { m = 1; y++; }
  }
  return out;
};

/** Mismo cálculo que el backend (DashboardService.vehiculos) sobre los eventos de ejemplo */
export const dashboardVehiculosDemo = (f: FiltroDashboard): DashboardVehiculos => {
  const dias = Math.round((ms(f.hasta) - ms(f.desde)) / DIA) + 1;
  const ant = { desde: iso(ms(f.desde) - dias * DIA), hasta: iso(ms(f.desde) - DIA) };
  const todos = EVENTOS.filter((e) => e.inicio >= ant.desde && e.inicio <= f.hasta && (!f.activo_id || e.activo_id === f.activo_id));
  const actual = todos.filter((e) => e.inicio >= f.desde);
  const previo = todos.filter((e) => e.inicio < f.desde);
  const v = (id: number) => VEHICULOS.find((x) => x.id === id)!;
  const hoy = ms(hoyISO());
  const dt = (e: Evento) => Math.max(1, Math.round(((e.fin ? ms(e.fin) : hoy) - ms(e.inicio)) / DIA) + 1);
  const gasto = (l: Evento[]) => redondear(l.reduce((s, e) => s + (e.monto ?? 0), 0));

  const total = gasto(actual);
  const prev = gasto(previo);

  const porV = new Map<number, Evento[]>();
  actual.forEach((e) => porV.set(e.activo_id, [...(porV.get(e.activo_id) ?? []), e]));
  const por_vehiculo = [...porV.entries()]
    .map(([id, l]) => {
      const t = l.map((e) => ms(e.inicio)).sort((a, b) => a - b);
      return {
        activo_id: id, placa: v(id).placa, vehiculo: v(id).nombre, gasto: gasto(l), ingresos: l.length,
        dias_taller: l.reduce((s, e) => s + dt(e), 0),
        dias_entre_ingresos: t.length > 1 ? Math.round((t[t.length - 1] - t[0]) / DIA / (t.length - 1)) : null,
      };
    })
    .sort((a, b) => b.gasto - a.gasto);

  const porT = new Map<string, Evento[]>();
  actual.forEach((e) => porT.set(e.taller, [...(porT.get(e.taller) ?? []), e]));

  const cerrados = actual.filter((e) => e.fin);
  const flotaVeh = VEHICULOS.filter((x) => !f.activo_id || x.id === f.activo_id);
  const conteo = (s: string) => flotaVeh.filter((x) => x.situacion === s).length;

  return {
    periodo: { desde: f.desde, hasta: f.hasta, anterior: ant },
    kpis: {
      gasto_total: total, gasto_anterior: prev,
      variacion_gasto: prev > 0 ? redondear(((total - prev) / prev) * 100) : null,
      ingresos: actual.length, ingresos_anterior: previo.length,
      gasto_promedio: actual.length ? redondear(total / actual.length) : 0,
      dias_promedio_taller: actual.length ? redondear(actual.reduce((s, e) => s + dt(e), 0) / actual.length) : 0,
      en_taller_ahora: actual.filter((e) => !e.fin).length,
      sin_factura: cerrados.filter((e) => e.monto == null).length,
      por_validar: cerrados.filter((e) => e.validacion === 'PENDIENTE').length,
    },
    por_mes: meses(f.desde, f.hasta).map((mes) => {
      const l = actual.filter((e) => e.inicio.startsWith(mes));
      return { mes, gasto: gasto(l), ingresos: l.length };
    }),
    por_vehiculo,
    por_taller: [...porT.entries()].map(([taller, l]) => ({ taller, gasto: gasto(l), ingresos: l.length })).sort((a, b) => b.gasto - a.gasto),
    flota: ['DISPONIBLE', 'ASIGNADO', 'EN_PRESTAMO', 'EN_TALLER'].map((s) => ({ situacion: s, cantidad: conteo(s) })),
    alertas: ALERTAS.filter((a) => !f.activo_id || a.activo_id === f.activo_id),
    vehiculos: VEHICULOS.map((x) => ({ id: x.id, placa: x.placa, nombre: x.nombre })),
  };
};
