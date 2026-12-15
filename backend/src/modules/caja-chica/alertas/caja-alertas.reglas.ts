/**
 * Reglas de alerta de caja chica. Están PROGRAMADAS aquí (no en tablas): cada regla es una función que mira los gastos y el saldo
 * de una caja en un mes y devuelve las alertas que saltan. Funciones puras: no tocan la base de datos.
 *
 *   ROJO   · SALDO_NEGATIVO     el saldo de la caja quedó en contra
 *          · GASTO_MAYOR        gasto MAYOR al límite de aprobación (300 Bs por defecto, `caja_parametro.monto_aprobacion`)
 *   ÁMBAR  · SALDO_BAJO         el saldo es menor a SALDO_MINIMO (500 Bs, igual para todas las cajas)
 *          · POSIBLE_ACTIVO     el detalle del gasto se parece a un activo del catálogo (laptop, impresora, celular...)
 *          · REPETIDA_MES       el mismo ítem se compró 2 o más veces en el mes
 *          · COMPRA_HABITUAL    el mismo ítem se compra todos los meses (este mes y los 2 anteriores)
 *
 * Los gastos de tipos con ruta (transporte local, logística menor) no cuentan para "repetida" ni "habitual": se repiten a diario.
 */

export const SALDO_MINIMO = 500;
/** Un ítem es "el mismo" cuando comparte al menos esta parte de sus palabras (índice de Jaccard) */
const PARECIDO_MINIMO = 0.6;
/** Meses anteriores que se miran para "compra habitual" */
export const MESES_HABITUAL = 2;

export type NivelAlerta = 'ROJO' | 'AMBAR';
export type CodigoAlerta = 'SALDO_NEGATIVO' | 'GASTO_MAYOR' | 'SALDO_BAJO' | 'POSIBLE_ACTIVO' | 'REPETIDA_MES' | 'COMPRA_HABITUAL';

export interface GastoAlerta {
  id: number;
  caja_id: number;
  fecha: string;
  detalle: string;
  monto: number;
  tipo_gasto: string;
  /** Tipo de gasto con ruta (origen / destino) */
  es_ruta: boolean;
}

export interface GastoEnAlerta {
  id: number;
  fecha: string;
  detalle: string;
  monto: number;
  /** Por qué entra en la alerta (p. ej. "parece: Laptop Dell (ACT-014)") */
  nota?: string;
}

export interface AlertaCaja {
  codigo: CodigoAlerta;
  nivel: NivelAlerta;
  titulo: string;
  detalle: string;
  gastos: GastoEnAlerta[];
}

/** palabra del catálogo → activo de ejemplo ("Laptop Dell (ACT-014)") */
export type VocabularioActivos = Map<string, string>;

// ───────────────────────── Palabras ─────────────────────────
const STOP = new Set([
  'para', 'por', 'con', 'sin', 'del', 'las', 'los', 'una', 'uno', 'unos', 'unas', 'que', 'por', 'pago', 'pagos', 'compra', 'compras',
  'comprar', 'servicio', 'servicios', 'material', 'materiales', 'varios', 'varias', 'oficina', 'almacen', 'greenfield', 'caja', 'chica',
  'gasto', 'gastos', 'entrega', 'retorno', 'recojo', 'cotizacion', 'factura', 'recibo', 'mes', 'dia', 'segun', 'solicitud', 'solicitado',
  'unidad', 'unidades', 'pieza', 'piezas', 'nuevo', 'nueva', 'nuevos', 'nuevas', 'modelo', 'marca', 'serie', 'tipo', 'color', 'negro', 'blanco',
  'gris', 'azul', 'rojo', 'verde', 'equipo', 'equipos', 'accesorio', 'accesorios', 'fijo', 'menor', 'general', 'otros', 'otro', 'activo', 'activos',
]);

const sinTildes = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Palabras significativas de un texto: minúsculas, sin tildes ni números, sin palabras vacías y en singular simple */
export const palabras = (texto: string): string[] => {
  const salida: string[] = [];
  for (const crudo of sinTildes((texto || '').toLowerCase()).split(/[^a-z0-9ñ]+/)) {
    if (crudo.length < 3 || /\d/.test(crudo) || STOP.has(crudo)) continue;
    const p = crudo.length > 4 && crudo.endsWith('es') ? crudo.slice(0, -2) : crudo.length > 3 && crudo.endsWith('s') ? crudo.slice(0, -1) : crudo;
    if (!STOP.has(p) && !salida.includes(p)) salida.push(p);
  }
  return salida;
};

const jaccard = (a: string[], b: string[]): number => {
  if (!a.length || !b.length) return 0;
  const B = new Set(b);
  const comunes = a.filter((x) => B.has(x)).length;
  return comunes / (a.length + b.length - comunes);
};

// ───────────────────────── Catálogo de activos ─────────────────────────
/** Arma el vocabulario con el nombre y el tipo de cada activo del catálogo (las marcas no cuentan: "cable Samsung" no es un celular) */
export const construirVocabulario = (activos: { nombre: string; tipo_activo: string; codigo: string | null }[]): VocabularioActivos => {
  const v: VocabularioActivos = new Map();
  for (const a of activos) {
    const ejemplo = `${a.nombre}${a.codigo ? ` (${a.codigo})` : ''}`;
    for (const p of [...palabras(a.nombre), ...palabras(a.tipo_activo.replace(/_/g, ' '))]) if (!v.has(p)) v.set(p, ejemplo);
  }
  return v;
};

// ───────────────────────── Agrupar ítems parecidos ─────────────────────────
interface Grupo {
  base: string[];
  gastos: GastoAlerta[];
}

const agrupar = (gastos: GastoAlerta[]): Grupo[] => {
  const grupos: Grupo[] = [];
  for (const g of gastos) {
    if (g.es_ruta) continue;
    const pal = palabras(g.detalle);
    if (!pal.length) continue;
    const grupo = grupos.find((x) => jaccard(x.base, pal) >= PARECIDO_MINIMO);
    if (grupo) grupo.gastos.push(g);
    else grupos.push({ base: pal, gastos: [g] });
  }
  return grupos;
};

const corto = (s: string, n = 60): string => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const bs = (n: number): string => `${Number.isInteger(n) ? n : n.toFixed(2)} Bs`;
const resumen = (g: GastoAlerta, nota?: string): GastoEnAlerta => ({ id: g.id, fecha: g.fecha, detalle: g.detalle, monto: g.monto, ...(nota ? { nota } : {}) });
const suma = (gs: { monto: number }[]): number => Math.round(gs.reduce((s, g) => s + g.monto, 0) * 100) / 100;

// ───────────────────────── Evaluar una caja ─────────────────────────
export interface EntradaCaja {
  /** Gastos vigentes del mes */
  gastosMes: GastoAlerta[];
  /** Gastos vigentes de los meses anteriores, del más reciente al más antiguo (MESES_HABITUAL meses) */
  gastosPrevios: GastoAlerta[][];
  /** Saldo de la caja al cierre del mes */
  saldo: number;
  /** Un gasto MAYOR a este monto es alerta */
  limite: number;
  vocabulario: VocabularioActivos;
}

export const evaluarCaja = (e: EntradaCaja): AlertaCaja[] => {
  const alertas: AlertaCaja[] = [];

  // Saldo (rojo si quedó en contra; ámbar si es menor al mínimo)
  if (e.saldo < 0) {
    alertas.push({ codigo: 'SALDO_NEGATIVO', nivel: 'ROJO', titulo: 'Saldo en contra', detalle: `La caja quedó con ${bs(e.saldo)}`, gastos: [] });
  } else if (e.saldo < SALDO_MINIMO) {
    alertas.push({ codigo: 'SALDO_BAJO', nivel: 'AMBAR', titulo: `Saldo menor a ${bs(SALDO_MINIMO)}`, detalle: `Quedan ${bs(e.saldo)}`, gastos: [] });
  }

  // Gasto mayor al límite
  const mayores = e.gastosMes.filter((g) => g.monto > e.limite);
  if (mayores.length) {
    alertas.push({
      codigo: 'GASTO_MAYOR',
      nivel: 'ROJO',
      titulo: `${mayores.length === 1 ? '1 gasto mayor' : `${mayores.length} gastos mayores`} a ${bs(e.limite)}`,
      detalle: `Suman ${bs(suma(mayores))}`,
      gastos: mayores.map((g) => resumen(g)),
    });
  }

  // Posible compra de activo: el detalle usa palabras del catálogo de activos
  const activos: GastoEnAlerta[] = [];
  for (const g of e.gastosMes) {
    const coincidencias = palabras(g.detalle).filter((p) => e.vocabulario.has(p));
    if (coincidencias.length) activos.push(resumen(g, `parece: ${e.vocabulario.get(coincidencias[0])} · palabra "${coincidencias[0]}"`));
  }
  if (activos.length) {
    alertas.push({
      codigo: 'POSIBLE_ACTIVO',
      nivel: 'AMBAR',
      titulo: activos.length === 1 ? 'Posible compra de un activo' : `${activos.length} posibles compras de activos`,
      detalle: 'El detalle se parece a un activo del catálogo; confirma si hay que registrarlo como activo',
      gastos: activos,
    });
  }

  // Compras repetidas en el mes y compras de todos los meses
  const gruposMes = agrupar(e.gastosMes);
  const gruposPrevios = e.gastosPrevios.map(agrupar);
  for (const grupo of gruposMes) {
    const nombre = corto(grupo.gastos[0].detalle);
    if (grupo.gastos.length >= 2) {
      alertas.push({
        codigo: 'REPETIDA_MES',
        nivel: 'AMBAR',
        titulo: `"${nombre}" comprado ${grupo.gastos.length} veces en el mes`,
        detalle: `Suman ${bs(suma(grupo.gastos))}`,
        gastos: grupo.gastos.map((g) => resumen(g)),
      });
    }
    const todosLosMeses = gruposPrevios.length === MESES_HABITUAL && gruposPrevios.every((gs) => gs.some((x) => jaccard(x.base, grupo.base) >= PARECIDO_MINIMO));
    if (todosLosMeses) {
      alertas.push({
        codigo: 'COMPRA_HABITUAL',
        nivel: 'AMBAR',
        titulo: `"${nombre}" se compra todos los meses`,
        detalle: `Está en este mes y en los ${MESES_HABITUAL} anteriores`,
        gastos: grupo.gastos.map((g) => resumen(g)),
      });
    }
  }
  return alertas;
};
