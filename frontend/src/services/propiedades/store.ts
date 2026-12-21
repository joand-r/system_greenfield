import { MODO_DEMO } from '../../config/env';
import { propiedadesApi } from './api';
import { datosDemoPropiedades } from '../../mocks/propiedades.demo';
import { hoyISO } from '../../utils/fecha';
import {
  NOMBRE_COMBUSTIBLES,
  NOMBRE_TANQUE,
  type Ajuste,
  type BitacoraEquipo,
  type Campana,
  type CargaCombustible,
  type ClaveLista,
  type Conteo,
  type Deposito,
  type Entrada,
  type Equipo,
  type IncidenteItem,
  type EstadoEquipo,
  type EstadoPropiedades,
  type Item,
  type Lote,
  type LoteCampana,
  type MantenimientoEquipo,
  type Pedido,
  type PlanTarea,
  type Resultado,
  type Salida,
  type Traspaso,
} from '../../components/propiedades/types';

/**
 * Almacén en memoria del módulo Propiedades.
 * Primero se construye todo lo visual con datos locales; después cada acción de aquí se reemplaza por una llamada
 * a la API (las pantallas no cambian: solo hablan con `acciones` y con las funciones de lectura).
 */

const vacio = (): EstadoPropiedades => ({
  miPersonalId: null,
  propiedadActiva: 'todas',
  propiedades: [],
  personal: [],
  proveedores: [],
  talleres: [],
  activosDisponibles: [],
  listas: [],
  depositos: [],
  items: [],
  entradas: [],
  salidas: [],
  traspasos: [],
  ajustes: [],
  incidentes: [],
  conteos: [],
  pedidos: [],
  equipos: [],
  bitacora: [],
  planTareas: [],
  mantenimientos: [],
  cargas: [],
  lotes: [],
  campanas: [],
  lotesCampana: [],
});

let estado: EstadoPropiedades = MODO_DEMO ? datosDemoPropiedades() : vacio();
const oyentes = new Set<() => void>();

export const leerEstado = (): EstadoPropiedades => estado;
export const suscribir = (f: () => void): (() => void) => {
  oyentes.add(f);
  return () => {
    oyentes.delete(f);
  };
};
const poner = (parche: Partial<EstadoPropiedades>) => {
  estado = { ...estado, ...parche };
  oyentes.forEach((f) => f());
};

const sigId = (a: { id: number }[]) => a.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const numero = (prefijo: string, a: { id: number }[]) => `${prefijo}-${String(sigId(a)).padStart(4, '0')}`;
const upsert = <T extends { id: number }>(a: T[], d: Omit<T, 'id'> & { id?: number }): { lista: T[]; id: number } => {
  if (d.id != null && a.some((x) => x.id === d.id)) return { lista: a.map((x) => (x.id === d.id ? ({ ...x, ...d } as T) : x)), id: d.id };
  const id = sigId(a);
  return { lista: [...a, { ...d, id } as T], id };
};
/** Siguiente número para un código tipo "DEP-N3" o "L-02": el mayor que ya existe + 1 */
const siguienteNumero = (codigos: string[]): number => codigos.reduce((m, c) => Math.max(m, Number(c.match(/(\d+)$/)?.[1] ?? 0)), 0) + 1;
const mal = (error: string): Resultado => ({ ok: false, error });

// ── Lecturas derivadas ───────────────────────────────────────────────────────────────────────────────

/** Stock por depósito e ítem: entradas − salidas emitidas (menos lo devuelto) − cargas ± traspasos ± ajustes */
export const calcularStock = (e: EstadoPropiedades): Map<string, number> => {
  const m = new Map<string, number>();
  const sumar = (dep: number, item: number, c: number) => m.set(`${dep}:${item}`, (m.get(`${dep}:${item}`) ?? 0) + c);
  e.entradas.forEach((x) => x.items.forEach((l) => sumar(x.depositoId, l.itemId, l.cantidad)));
  e.salidas.filter((s) => s.estado === 'emitida').forEach((s) => s.items.forEach((l) => sumar(s.depositoId, l.itemId, -(l.cantidad - l.devuelto))));
  e.cargas.forEach((c) => sumar(c.depositoId, c.itemId, -c.litros));
  e.traspasos.forEach((t) =>
    t.items.forEach((l) => {
      sumar(t.origenId, l.itemId, -l.cantidad);
      sumar(t.destinoId, l.itemId, l.cantidad);
    }),
  );
  e.ajustes.forEach((a) => sumar(a.depositoId, a.itemId, a.cantidad));
  return m;
};
export const stockDe = (m: Map<string, number>, depositoId: number, itemId: number): number => Math.round((m.get(`${depositoId}:${itemId}`) ?? 0) * 1000) / 1000;

/** Costo promedio ponderado (Bs) de un ítem según todas sus entradas */
export const costoPromedio = (e: EstadoPropiedades, itemId: number): number => {
  let cant = 0;
  let total = 0;
  // Las entradas sin costo (0) las registró alguien sin el permiso de costos: no cuentan para el promedio
  e.entradas.forEach((x) => x.items.filter((l) => l.itemId === itemId && l.costoUnit > 0).forEach((l) => ((cant += l.cantidad), (total += l.cantidad * l.costoUnit))));
  return cant > 0 ? total / cant : 0;
};

export const nombreLista = (e: EstadoPropiedades, id: number | null | undefined): string => (id == null ? '—' : (e.listas.find((l) => l.id === id)?.nombre ?? '—'));
export const valoresLista = (e: EstadoPropiedades, lista: ClaveLista, soloActivos = true) => e.listas.filter((l) => l.lista === lista && (!soloActivos || l.activo));
export const nombrePersonal = (e: EstadoPropiedades, id: number | null | undefined): string => (id == null ? '—' : (e.personal.find((p) => p.id === id)?.nombre ?? '—'));
export const propiedadDeDeposito = (e: EstadoPropiedades, depositoId: number): number | undefined => e.depositos.find((d) => d.id === depositoId)?.propiedadId;
export const esTanque = (e: EstadoPropiedades, d: Deposito): boolean => nombreLista(e, d.tipoId) === NOMBRE_TANQUE;
export const esCombustible = (e: EstadoPropiedades, i: Item): boolean => nombreLista(e, i.categoriaId) === NOMBRE_COMBUSTIBLES;

/** Lectura actual de un equipo: la mayor entre la inicial, la bitácora, las cargas y los mantenimientos */
export const lecturaActual = (e: EstadoPropiedades, q: Equipo): number =>
  Math.max(
    q.lecturaInicial,
    ...e.bitacora.filter((b) => b.equipoId === q.id).map((b) => b.lecturaFinal),
    ...e.cargas.filter((c) => c.equipoId === q.id).map((c) => c.lectura),
    ...e.mantenimientos.filter((m) => m.equipoId === q.id).map((m) => m.lectura),
  );

export interface EstadoTarea {
  tarea: PlanTarea;
  /** 'vencida' | 'proxima' | 'al_dia' | 'sin_historial' */
  estado: 'vencida' | 'proxima' | 'al_dia' | 'sin_historial';
  ultima: MantenimientoEquipo | null;
  /** Lo que falta por medidor (negativo = pasado). null si la tarea no se mide así. */
  faltaMedidor: number | null;
  faltaDias: number | null;
}

const dias = (desde: string, hasta: string) => Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 86400000);

/** Cuándo toca cada tarea del plan de un equipo (por horas/km y/o por días desde la última vez que se hizo) */
export const estadoTareas = (e: EstadoPropiedades, q: Equipo): EstadoTarea[] => {
  const act = lecturaActual(e, q);
  const hoy = hoyISO();
  return e.planTareas
    .filter((t) => t.equipoId === q.id && t.activo)
    .map((tarea) => {
      const ultima = e.mantenimientos.filter((m) => m.equipoId === q.id && m.tareaIds.includes(tarea.id)).sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null;
      // Punto de partida: el mantenimiento registrado más reciente, o la "última vez" que se anotó al crear la tarea
      const base = ultima ? { fecha: ultima.fecha, lectura: ultima.lectura } : tarea.ultimaFecha || tarea.ultimaLectura != null ? { fecha: tarea.ultimaFecha, lectura: tarea.ultimaLectura } : null;
      if (!base) return { tarea, estado: 'sin_historial', ultima, faltaMedidor: null, faltaDias: null };
      const faltaMedidor = tarea.cadaValor != null && base.lectura != null ? base.lectura + tarea.cadaValor - act : null;
      const faltaDias = tarea.cadaDias != null && base.fecha ? tarea.cadaDias - dias(base.fecha, hoy) : null;
      if (faltaMedidor == null && faltaDias == null) return { tarea, estado: 'sin_historial', ultima, faltaMedidor: null, faltaDias: null };
      const vencida = (faltaMedidor != null && faltaMedidor <= 0) || (faltaDias != null && faltaDias <= 0);
      const proxima = (faltaMedidor != null && tarea.cadaValor != null && faltaMedidor <= tarea.cadaValor * 0.1) || (faltaDias != null && faltaDias <= 7);
      return { tarea, estado: vencida ? 'vencida' : proxima ? 'proxima' : 'al_dia', ultima, faltaMedidor, faltaDias };
    });
};

/** Rendimiento de cada carga con tanque lleno: litros ÷ lo recorrido/trabajado desde la carga llena anterior */
export const rendimientoCarga = (e: EstadoPropiedades, c: CargaCombustible): { valor: number; unidad: string } | null => {
  const q = e.equipos.find((x) => x.id === c.equipoId);
  if (!q || !c.tanqueLleno) return null;
  const previa = e.cargas
    .filter((x) => x.equipoId === c.equipoId && x.tanqueLleno && (x.fecha < c.fecha || (x.fecha === c.fecha && x.id < c.id)))
    .sort((a, b) => b.lectura - a.lectura)[0];
  if (!previa || c.lectura <= previa.lectura) return null;
  const recorrido = c.lectura - previa.lectura;
  return q.tipoMedidor === 'horas' ? { valor: c.litros / recorrido, unidad: 'L/h' } : { valor: (c.litros / recorrido) * 100, unidad: 'L/100 km' };
};

// ── Acciones (todas devuelven { ok } para que la pantalla muestre el aviso) ──────────────────────────
const accionesDemo = {
  elegirPropiedad: (id: number | 'todas') => poner({ propiedadActiva: id }),

  // Listas de valores únicos
  crearValor: (lista: ClaveLista, nombre: string): Resultado => {
    const n = nombre.trim();
    if (!n) return mal('Escribe el nombre');
    if (estado.listas.some((l) => l.lista === lista && l.nombre.toLowerCase() === n.toLowerCase())) return mal('Ese valor ya existe en la lista');
    poner({ listas: [...estado.listas, { id: sigId(estado.listas), lista, nombre: n, activo: true, sistema: false }] });
    return { ok: true };
  },
  renombrarValor: (id: number, nombre: string): Resultado => {
    const v = estado.listas.find((l) => l.id === id);
    const n = nombre.trim();
    if (!v || !n) return mal('Escribe el nombre');
    if (v.sistema) return mal('Es un valor del sistema: no se renombra');
    if (estado.listas.some((l) => l.id !== id && l.lista === v.lista && l.nombre.toLowerCase() === n.toLowerCase())) return mal('Ese valor ya existe en la lista');
    poner({ listas: estado.listas.map((l) => (l.id === id ? { ...l, nombre: n } : l)) });
    return { ok: true };
  },
  alternarValor: (id: number): Resultado => {
    const v = estado.listas.find((l) => l.id === id);
    if (!v) return mal('No existe');
    if (v.sistema) return mal('Es un valor del sistema: no se desactiva');
    poner({ listas: estado.listas.map((l) => (l.id === id ? { ...l, activo: !l.activo } : l)) });
    return { ok: true };
  },

  // Personal designado por propiedad (lugar_personal)
  guardarPersonalPropiedad: (propiedadId: number, personalIds: number[]): Resultado => {
    poner({ propiedades: estado.propiedades.map((p) => (p.id === propiedadId ? { ...p, personalIds } : p)) });
    return { ok: true };
  },

  // Depósitos e ítems
  guardarDeposito: (d: Omit<Deposito, 'id' | 'codigo'> & { id?: number; codigo?: string }): Resultado => {
    if (!d.nombre.trim()) return mal('Escribe el nombre del depósito');
    const prop = estado.propiedades.find((p) => p.id === d.propiedadId);
    const previo = d.id != null ? estado.depositos.find((x) => x.id === d.id) : undefined;
    const codigo = previo?.codigo ?? d.codigo ?? `DEP-${prop?.inicial ?? 'X'}${siguienteNumero(estado.depositos.filter((x) => x.propiedadId === d.propiedadId).map((x) => x.codigo))}`;
    const r = upsert(estado.depositos, { ...d, codigo, nombre: d.nombre.trim() } as Deposito);
    poner({ depositos: r.lista });
    return { ok: true, id: r.id };
  },
  guardarItem: (d: Omit<Item, 'id' | 'codigo'> & { id?: number; codigo?: string }): Resultado => {
    if (!d.nombre.trim()) return mal('Escribe el nombre del ítem');
    if (estado.items.some((x) => x.id !== d.id && x.nombre.toLowerCase() === d.nombre.trim().toLowerCase())) return mal('Ya existe un ítem con ese nombre');
    const previoItem = d.id != null ? estado.items.find((x) => x.id === d.id) : undefined;
    const codigo = previoItem?.codigo ?? d.codigo ?? `IT-${String(siguienteNumero(estado.items.map((x) => x.codigo))).padStart(4, '0')}`;
    const r = upsert(estado.items, { ...d, codigo, nombre: d.nombre.trim() } as Item);
    poner({ items: r.lista });
    return { ok: true, id: r.id };
  },

  // Movimientos de inventario
  registrarEntrada: (d: Omit<Entrada, 'id' | 'numero'>): Resultado => {
    if (!d.items.length) return mal('Agrega al menos un ítem');
    const e: Entrada = { ...d, id: sigId(estado.entradas), numero: numero('EN', estado.entradas) };
    poner({ entradas: [...estado.entradas, e] });
    return { ok: true, id: e.id };
  },
  marcarEntradaPagada: (id: number): Resultado => {
    poner({ entradas: estado.entradas.map((x) => (x.id === id ? { ...x, pagada: true } : x)) });
    return { ok: true };
  },

  registrarSalida: (d: Omit<Salida, 'id' | 'numero' | 'estado' | 'motivoAnulacion'>): Resultado => {
    if (!d.items.length) return mal('Agrega al menos un ítem');
    const stock = calcularStock(estado);
    for (const l of d.items) {
      const disp = stockDe(stock, d.depositoId, l.itemId);
      if (l.cantidad > disp) return mal(`No hay stock suficiente de ${estado.items.find((i) => i.id === l.itemId)?.nombre ?? 'un ítem'} (disponible: ${disp})`);
    }
    const s: Salida = { ...d, id: sigId(estado.salidas), numero: numero('SA', estado.salidas), estado: 'emitida', motivoAnulacion: null };
    poner({ salidas: [...estado.salidas, s] });
    return { ok: true, id: s.id };
  },
  anularSalida: (id: number, motivo: string): Resultado => {
    if (!motivo.trim()) return mal('Escribe el motivo de la anulación');
    poner({ salidas: estado.salidas.map((s) => (s.id === id ? { ...s, estado: 'anulada', motivoAnulacion: motivo.trim() } : s)) });
    return { ok: true };
  },
  devolverItem: (salidaId: number, itemId: number, cantidad: number): Resultado => {
    const s = estado.salidas.find((x) => x.id === salidaId);
    const l = s?.items.find((x) => x.itemId === itemId);
    if (!s || !l) return mal('No existe');
    if (cantidad <= 0 || cantidad > l.cantidad - l.devuelto) return mal(`Solo se puede devolver hasta ${l.cantidad - l.devuelto}`);
    poner({ salidas: estado.salidas.map((x) => (x.id === salidaId ? { ...x, items: x.items.map((y) => (y.itemId === itemId ? { ...y, devuelto: y.devuelto + cantidad } : y)) } : x)) });
    return { ok: true };
  },

  registrarTraspaso: (d: Omit<Traspaso, 'id' | 'numero'>): Resultado => {
    if (d.origenId === d.destinoId) return mal('El origen y el destino deben ser distintos');
    if (!d.items.length) return mal('Agrega al menos un ítem');
    const stock = calcularStock(estado);
    for (const l of d.items) {
      const disp = stockDe(stock, d.origenId, l.itemId);
      if (l.cantidad > disp) return mal(`No hay stock suficiente de ${estado.items.find((i) => i.id === l.itemId)?.nombre ?? 'un ítem'} en el origen (disponible: ${disp})`);
    }
    const t: Traspaso = { ...d, id: sigId(estado.traspasos), numero: numero('TR', estado.traspasos) };
    poner({ traspasos: [...estado.traspasos, t] });
    return { ok: true, id: t.id };
  },

  registrarAjuste: (d: Omit<Ajuste, 'id' | 'conteoId'>): Resultado => {
    if (!d.cantidad) return mal('La cantidad no puede ser cero');
    const disp = stockDe(calcularStock(estado), d.depositoId, d.itemId);
    if (disp + d.cantidad < 0) return mal(`El stock quedaría negativo (hay ${disp})`);
    poner({ ajustes: [...estado.ajustes, { ...d, id: sigId(estado.ajustes), conteoId: null }] });
    return { ok: true };
  },
  registrarIncidente: (d: Omit<IncidenteItem, 'id' | 'ajusteId'>): Resultado => {
    const it = estado.items.find((i) => i.id === d.itemId);
    if (!it || it.clase !== 'herramienta') return mal('El incidente es solo para herramientas');
    if (!d.descripcion.trim()) return mal('Cuenta qué pasó');
    if (!(d.cantidad > 0)) return mal('Indica cuántas unidades se afectaron');
    const disp = stockDe(calcularStock(estado), d.depositoId, d.itemId);
    if (d.cantidad > disp) return mal(`Solo hay ${disp} en ese depósito`);
    const nombreMotivo = d.tipo === 'dano' ? 'Rotura' : d.tipo === 'perdida' ? 'Pérdida' : 'Robo';
    const motivo = estado.listas.find((l) => l.lista === 'motivo_ajuste' && l.nombre === nombreMotivo) ?? estado.listas.find((l) => l.lista === 'motivo_ajuste');
    if (!motivo) return mal('Falta un motivo de ajuste en Configuración');
    const ajusteId = sigId(estado.ajustes);
    const texto = `${nombreMotivo}: ${d.descripcion.trim()}`;
    poner({
      ajustes: [...estado.ajustes, { id: ajusteId, depositoId: d.depositoId, itemId: d.itemId, fecha: d.fecha, cantidad: -d.cantidad, motivoId: motivo.id, nota: texto, conteoId: null }],
      incidentes: [...estado.incidentes, { ...d, descripcion: d.descripcion.trim(), id: sigId(estado.incidentes), ajusteId }],
    });
    return { ok: true };
  },
  abrirConteo: (depositoId: number): Resultado => {
    if (estado.conteos.some((c) => c.depositoId === depositoId && c.estado === 'abierta')) return mal('Ese depósito ya tiene un conteo abierto');
    const stock = calcularStock(estado);
    const lineas = estado.items
      .filter((i) => i.activo && (stockDe(stock, depositoId, i.id) !== 0 || i.depositoHabitualId === depositoId))
      .map((i) => ({ itemId: i.id, sistema: stockDe(stock, depositoId, i.id), contado: null as number | null }));
    const c: Conteo = { id: sigId(estado.conteos), depositoId, fecha: hoyISO(), estado: 'abierta', lineas };
    poner({ conteos: [...estado.conteos, c] });
    return { ok: true, id: c.id };
  },
  anotarConteo: (id: number, itemId: number, contado: number | null): Resultado => {
    poner({ conteos: estado.conteos.map((c) => (c.id === id ? { ...c, lineas: c.lineas.map((l) => (l.itemId === itemId ? { ...l, contado } : l)) } : c)) });
    return { ok: true };
  },
  cerrarConteo: (id: number): Resultado => {
    const c = estado.conteos.find((x) => x.id === id);
    if (!c) return mal('No existe');
    if (c.lineas.some((l) => l.contado == null)) return mal('Falta anotar lo contado de algunos ítems');
    const motivo = estado.listas.find((l) => l.lista === 'motivo_ajuste' && l.nombre === 'Error de conteo') ?? estado.listas.find((l) => l.lista === 'motivo_ajuste');
    if (!motivo) return mal('Falta crear un motivo de ajuste en Configuración');
    let nuevos = estado.ajustes;
    c.lineas.forEach((l) => {
      const dif = (l.contado ?? 0) - l.sistema;
      if (dif !== 0) nuevos = [...nuevos, { id: sigId(nuevos), depositoId: c.depositoId, itemId: l.itemId, fecha: hoyISO(), cantidad: dif, motivoId: motivo.id, nota: 'Diferencia del conteo', conteoId: c.id }];
    });
    poner({ ajustes: nuevos, conteos: estado.conteos.map((x) => (x.id === id ? { ...x, estado: 'cerrada' } : x)) });
    return { ok: true };
  },

  // Solicitud de insumos
  crearPedido: (d: Omit<Pedido, 'id' | 'numero' | 'estado' | 'motivoRechazo'>): Resultado => {
    if (!d.items.length) return mal('Agrega al menos un ítem');
    const p: Pedido = { ...d, id: sigId(estado.pedidos), numero: numero('PI', estado.pedidos), estado: 'pendiente', motivoRechazo: null };
    poner({ pedidos: [...estado.pedidos, p] });
    return { ok: true, id: p.id };
  },
  resolverPedido: (id: number, aprobar: boolean, motivo = ''): Resultado => {
    if (!aprobar && !motivo.trim()) return mal('Escribe el motivo del rechazo');
    poner({ pedidos: estado.pedidos.map((p) => (p.id === id ? { ...p, estado: aprobar ? 'aprobada' : 'rechazada', motivoRechazo: aprobar ? null : motivo.trim() } : p)) });
    return { ok: true };
  },
  cancelarPedido: (id: number): Resultado => {
    poner({ pedidos: estado.pedidos.map((p) => (p.id === id ? { ...p, estado: 'cancelada' } : p)) });
    return { ok: true };
  },
  atenderPedido: (id: number, depositoId: number): Resultado => {
    const p = estado.pedidos.find((x) => x.id === id);
    if (!p) return mal('No existe');
    const r = accionesDemo.registrarSalida({ depositoId, fecha: hoyISO(), responsableId: p.solicitanteId, equipoId: p.equipoId, loteId: p.loteId, labor: p.labor, pedidoId: p.id, items: p.items.map((l) => ({ itemId: l.itemId, cantidad: l.cantidad, devuelto: 0 })) });
    if (!r.ok) return r;
    poner({ pedidos: estado.pedidos.map((x) => (x.id === id ? { ...x, estado: 'atendida' } : x)) });
    return r;
  },

  // Equipos y hoja de vida
  habilitarEquipo: (d: Omit<Equipo, 'id' | 'estado'>): Resultado => {
    if (estado.equipos.some((q) => q.activoId === d.activoId)) return mal('Ese activo ya es un equipo');
    const codigo = d.codigo.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!codigo) return mal('Escribe el código del equipo');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(codigo)) return mal('El código solo puede tener letras, números y los signos - _ . /');
    if (estado.equipos.some((q) => q.codigo.toUpperCase() === codigo)) return mal(`Ya existe un equipo con el código ${codigo}`);
    const q: Equipo = { ...d, codigo, id: sigId(estado.equipos), estado: 'operativo' };
    poner({ equipos: [...estado.equipos, q] });
    return { ok: true, id: q.id };
  },
  guardarEquipo: (q: Equipo): Resultado => {
    const codigo = q.codigo.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!codigo) return mal('Escribe el código del equipo');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(codigo)) return mal('El código solo puede tener letras, números y los signos - _ . /');
    if (estado.equipos.some((x) => x.id !== q.id && x.codigo.toUpperCase() === codigo)) return mal(`Ya existe un equipo con el código ${codigo}`);
    poner({ equipos: estado.equipos.map((x) => (x.id === q.id ? { ...q, codigo } : x)) });
    return { ok: true };
  },
  cambiarEstadoEquipo: (id: number, nuevo: EstadoEquipo): Resultado => {
    poner({ equipos: estado.equipos.map((x) => (x.id === id ? { ...x, estado: nuevo } : x)) });
    return { ok: true };
  },
  registrarBitacora: (d: Omit<BitacoraEquipo, 'id'>): Resultado => {
    if (d.lecturaFinal < d.lecturaInicial) return mal('La lectura final no puede ser menor que la inicial');
    poner({ bitacora: [...estado.bitacora, { ...d, id: sigId(estado.bitacora) }] });
    return { ok: true };
  },
  guardarTarea: (d: Omit<PlanTarea, 'id'> & { id?: number }): Resultado => {
    if (!d.nombre.trim()) return mal('Escribe el nombre de la tarea');
    if (d.cadaValor == null && d.cadaDias == null) return mal('Indica cada cuánto se repite (horas/km o días)');
    poner({ planTareas: upsert(estado.planTareas, d as PlanTarea).lista });
    return { ok: true };
  },
  alternarTarea: (id: number): Resultado => {
    poner({ planTareas: estado.planTareas.map((t) => (t.id === id ? { ...t, activo: !t.activo } : t)) });
    return { ok: true };
  },
  registrarMantenimiento: (d: Omit<MantenimientoEquipo, 'id' | 'salidaId'> & { depositoId: number | null }): Resultado => {
    if (!d.descripcion.trim() && !d.tareaIds.length) return mal('Describe el trabajo o marca las tareas hechas');
    const { depositoId, ...datos } = d;
    let salidaId: number | null = null;
    if (datos.insumos.length) {
      if (!depositoId) return mal('Elige de qué depósito salen los insumos');
      // Los insumos salen del almacén "hacia el equipo": se valida el stock y baja como cualquier otra salida
      const r = accionesDemo.registrarSalida({ depositoId, fecha: datos.fecha, responsableId: null, equipoId: datos.equipoId, loteId: null, labor: 'Mantenimiento', pedidoId: null, items: datos.insumos.map((l) => ({ itemId: l.itemId, cantidad: l.cantidad, devuelto: 0 })) });
      if (!r.ok) return r;
      salidaId = r.id ?? null;
    }
    poner({ mantenimientos: [...estado.mantenimientos, { ...datos, id: sigId(estado.mantenimientos), salidaId }] });
    return { ok: true };
  },

  // Combustible
  registrarCarga: (d: Omit<CargaCombustible, 'id'>): Resultado => {
    if (d.litros <= 0) return mal('Los litros deben ser mayores que cero');
    const disp = stockDe(calcularStock(estado), d.depositoId, d.itemId);
    if (d.litros > disp) return mal(`El tanque solo tiene ${disp} L`);
    const q = estado.equipos.find((x) => x.id === d.equipoId);
    if (q && d.lectura < lecturaActual(estado, q)) return mal(`La lectura no puede ser menor que la actual (${lecturaActual(estado, q)})`);
    poner({ cargas: [...estado.cargas, { ...d, id: sigId(estado.cargas) }] });
    return { ok: true };
  },

  // Lotes y campañas
  guardarLote: (d: Omit<Lote, 'id' | 'padreId'> & { id?: number }): Resultado => {
    const codigo = d.codigo.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!codigo) return mal('Escribe el código del lote');
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(codigo)) return mal('El código solo puede tener letras, números y los signos - _ . /');
    const previo = d.id != null ? estado.lotes.find((l) => l.id === d.id) : undefined;
    const propiedadId = previo?.propiedadId ?? d.propiedadId;
    // El código lo escriben ellos y es el identificador: no se repite dentro de la propiedad
    if (estado.lotes.some((l) => l.propiedadId === propiedadId && l.codigo === codigo && l.id !== d.id)) return mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
    const sup = Number(d.superficieHa) || 0;
    if (previo?.padreId != null) {
      const madre = estado.lotes.find((l) => l.id === previo.padreId);
      const otros = estado.lotes.filter((l) => l.padreId === previo.padreId && l.id !== previo.id).reduce((s, l) => s + l.superficieHa, 0);
      if (madre && otros + sup > madre.superficieHa + 0.005) return mal(`Los sublotes suman ${otros + sup} ha y el lote ${madre.codigo} tiene ${madre.superficieHa} ha`);
    } else if (previo) {
      const hijos = estado.lotes.filter((l) => l.padreId === previo.id).reduce((s, l) => s + l.superficieHa, 0);
      if (hijos > sup + 0.005) return mal(`Los sublotes suman ${hijos} ha y el lote ${codigo} tendría ${sup} ha`);
    }
    const r = upsert(estado.lotes, { ...d, propiedadId, codigo, nombre: d.nombre?.trim() || codigo, padreId: previo?.padreId ?? null } as Lote);
    poner({ lotes: r.lista });
    return { ok: true, id: r.id };
  },
  /** Divide un lote en sublotes (LT-21 → LT-21-A, LT-21-B...) */
  dividirLote: (d: { loteId: number; partes: { codigo: string; superficieHa: number }[] }): Resultado => {
    const madre = estado.lotes.find((l) => l.id === d.loteId);
    if (!madre) return mal('El lote no existe');
    if (madre.padreId != null) return mal('Un sublote no se puede dividir más');
    if (!d.partes.length || d.partes.length > 10) return mal('Indica de 1 a 10 sublotes');
    let suma = estado.lotes.filter((l) => l.padreId === madre.id).reduce((s, l) => s + l.superficieHa, 0);
    const vistos = new Set<string>();
    let lista = estado.lotes;
    let lc = estado.lotesCampana;
    const abiertas = new Set(estado.campanas.filter((c) => c.estado === 'abierta').map((c) => c.id));
    for (const q of d.partes) {
      const codigo = q.codigo.trim().toUpperCase().replace(/\s+/g, ' ');
      if (!codigo) return mal('Escribe el código de cada sublote');
      if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(codigo)) return mal('El código solo puede tener letras, números y los signos - _ . /');
      if (vistos.has(codigo)) return mal(`El código ${codigo} está repetido`);
      vistos.add(codigo);
      if (estado.lotes.some((l) => l.propiedadId === madre.propiedadId && l.codigo === codigo)) return mal(`Ya existe un lote con el código ${codigo} en esta propiedad`);
      const sup = Number(q.superficieHa);
      if (!(sup > 0)) return mal(`La superficie de ${codigo} debe ser mayor que cero`);
      suma += sup;
      const nuevoId = sigId(lista);
      lista = [...lista, { id: nuevoId, propiedadId: madre.propiedadId, codigo, nombre: codigo, superficieHa: sup, usoId: madre.usoId, activo: true, padreId: madre.id }];
      // Lo que el lote madre tenía sembrado en la campaña abierta pasa a cada sublote
      estado.lotesCampana.filter((x) => x.loteId === madre.id && abiertas.has(x.campanaId)).forEach((x) => {
        lc = [...lc, { ...x, id: sigId(lc), loteId: nuevoId }];
      });
    }
    if (suma > madre.superficieHa + 0.005) return mal(`Los sublotes suman ${Math.round(suma * 100) / 100} ha y el lote ${madre.codigo} tiene ${madre.superficieHa} ha`);
    poner({ lotes: lista, lotesCampana: lc });
    return { ok: true, id: madre.id };
  },
  guardarCampana: (d: Omit<Campana, 'id' | 'estado'>): Resultado => {
    if (!d.nombre.trim()) return mal('Escribe el nombre de la campaña');
    if (d.fin && d.fin < d.inicio) return mal('El fin no puede ser antes del inicio');
    if (estado.campanas.some((c) => c.nombre.trim().toLowerCase() === d.nombre.trim().toLowerCase())) return mal(`Ya existe la campaña ${d.nombre.trim()}`);
    poner({ campanas: [...estado.campanas, { ...d, id: sigId(estado.campanas), estado: 'abierta' }] });
    return { ok: true };
  },
  cerrarCampana: (id: number): Resultado => {
    poner({ campanas: estado.campanas.map((c) => (c.id === id ? { ...c, estado: 'cerrada', fin: c.fin ?? hoyISO() } : c)) });
    return { ok: true };
  },
  guardarLoteCampana: (d: Omit<LoteCampana, 'id'>): Resultado => {
    if (!d.cultivoId) return mal('Elige el cultivo');
    if (estado.lotes.some((l) => l.padreId === d.loteId)) return mal('Este lote está dividido: asigna el cultivo a cada sublote');
    const previo = estado.lotesCampana.find((x) => x.loteId === d.loteId && x.campanaId === d.campanaId);
    // Un lote tiene un solo cultivo por campaña: si ya estaba, se cambia
    poner({ lotesCampana: previo ? estado.lotesCampana.map((x) => (x === previo ? { ...previo, ...d } : x)) : [...estado.lotesCampana, { ...d, id: sigId(estado.lotesCampana) }] });
    return { ok: true };
  },
};

// ── Conexión con el servidor ──────────────────────────────────────────────────────────────────────
// En demo (VITE_DATOS_DEMO distinto de "false") todo vive en memoria. Con VITE_DATOS_DEMO=false el estado se lee del
// servidor (GET /propiedades/estado) y cada acción llama a su endpoint y vuelve a leer.

export interface EstadoCarga {
  cargando: boolean;
  cargado: boolean;
  error: string | null;
  /** Usuario para el que se cargó (al cambiar de sesión se vuelve a leer) */
  usuarioId: number | null;
}
let carga: EstadoCarga = { cargando: false, cargado: MODO_DEMO, error: null, usuarioId: null };
export const leerCarga = (): EstadoCarga => carga;
const ponerCarga = (c: Partial<EstadoCarga>) => {
  carga = { ...carga, ...c };
  oyentes.forEach((f) => f());
};

let pendiente: Promise<void> | null = null;
/** Lee todo el estado del servidor (si ya hay una lectura en curso, espera esa) */
export const cargarEstado = (usuarioId: number | null = carga.usuarioId): Promise<void> => {
  if (MODO_DEMO) return Promise.resolve();
  if (pendiente) return pendiente;
  ponerCarga({ cargando: true, error: null });
  pendiente = (async () => {
    try {
      const d = await propiedadesApi.estado();
      estado = { ...vacio(), ...d, propiedadActiva: estado.propiedadActiva };
      ponerCarga({ cargando: false, cargado: true, error: null, usuarioId });
    } catch (e: any) {
      ponerCarga({ cargando: false, error: e?.message || 'No se pudo leer Propiedades del servidor' });
    } finally {
      pendiente = null;
    }
  })();
  return pendiente;
};

/** Borra lo cargado (al cerrar sesión) */
export const reiniciarEstado = () => {
  if (MODO_DEMO) return;
  estado = vacio();
  ponerCarga({ cargado: false, cargando: false, error: null, usuarioId: null });
};

type Demo = typeof accionesDemo;
type SinElegir = Omit<Demo, 'elegirPropiedad'>;
/** Todas las acciones son asíncronas: devuelven { ok, id?, error? } (usar await) */
export type Acciones = { [K in keyof SinElegir]: (...a: Parameters<SinElegir[K]>) => Promise<Resultado> } & { elegirPropiedad: Demo['elegirPropiedad'] };

const { elegirPropiedad, ...enMemoria } = accionesDemo;
const construir = (): Acciones => {
  const salida: Record<string, unknown> = { elegirPropiedad };
  (Object.keys(enMemoria) as (keyof SinElegir)[]).forEach((k) => {
    salida[k] = MODO_DEMO
      ? async (...a: any[]) => (enMemoria[k] as (...x: any[]) => Resultado)(...a)
      : async (...a: any[]) => {
          const r = await (propiedadesApi as any)[k](...a);
          if (r.ok) await cargarEstado();
          return r as Resultado;
        };
  });
  return salida as Acciones;
};
export const acciones: Acciones = construir();
