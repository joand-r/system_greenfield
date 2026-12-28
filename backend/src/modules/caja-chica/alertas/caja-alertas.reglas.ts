export const SALDO_MINIMO = 500;
const PARECIDO_MINIMO = 0.6;
export const MESES_HABITUAL = 2;

export type NivelAlerta = 'ROJO' | 'AMBAR';
export type CodigoAlerta =
  'SALDO_NEGATIVO' | 'GASTO_MAYOR' | 'SALDO_BAJO' | 'POSIBLE_ACTIVO' | 'REPETIDA_MES' | 'COMPRA_HABITUAL';

export interface GastoAlerta {
  id: number;
  caja_id: number;
  fecha: string;
  detalle: string;
  monto: number;
  tipo_gasto: string;
  es_ruta: boolean;
}

export interface GastoEnAlerta {
  id: number;
  fecha: string;
  detalle: string;
  monto: number;
  nota?: string;
}

export interface AlertaCaja {
  codigo: CodigoAlerta;
  nivel: NivelAlerta;
  titulo: string;
  detalle: string;
  gastos: GastoEnAlerta[];
}

export type VocabularioActivos = Map<string, string>;

const STOP = new Set([
  'para',
  'por',
  'con',
  'sin',
  'del',
  'las',
  'los',
  'una',
  'uno',
  'unos',
  'unas',
  'que',
  'por',
  'pago',
  'pagos',
  'compra',
  'compras',
  'comprar',
  'servicio',
  'servicios',
  'material',
  'materiales',
  'varios',
  'varias',
  'oficina',
  'almacen',
  'greenfield',
  'caja',
  'chica',
  'gasto',
  'gastos',
  'entrega',
  'retorno',
  'recojo',
  'cotizacion',
  'factura',
  'recibo',
  'mes',
  'dia',
  'segun',
  'solicitud',
  'solicitado',
  'unidad',
  'unidades',
  'pieza',
  'piezas',
  'nuevo',
  'nueva',
  'nuevos',
  'nuevas',
  'modelo',
  'marca',
  'serie',
  'tipo',
  'color',
  'negro',
  'blanco',
  'gris',
  'azul',
  'rojo',
  'verde',
  'equipo',
  'equipos',
  'accesorio',
  'accesorios',
  'fijo',
  'menor',
  'general',
  'otros',
  'otro',
  'activo',
  'activos',
]);

const sinTildes = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

export const palabras = (texto: string): string[] => {
  const salida: string[] = [];
  for (const crudo of sinTildes((texto || '').toLowerCase()).split(/[^a-z0-9ñ]+/)) {
    if (crudo.length < 3 || /\d/.test(crudo) || STOP.has(crudo)) continue;
    const p =
      crudo.length > 4 && crudo.endsWith('es')
        ? crudo.slice(0, -2)
        : crudo.length > 3 && crudo.endsWith('s')
          ? crudo.slice(0, -1)
          : crudo;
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

export const construirVocabulario = (
  activos: { nombre: string; tipo_activo: string; codigo: string | null }[],
): VocabularioActivos => {
  const v: VocabularioActivos = new Map();
  for (const a of activos) {
    const ejemplo = `${a.nombre}${a.codigo ? ` (${a.codigo})` : ''}`;
    for (const p of [...palabras(a.nombre), ...palabras(a.tipo_activo.replace(/_/g, ' '))])
      if (!v.has(p)) v.set(p, ejemplo);
  }
  return v;
};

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
const resumen = (g: GastoAlerta, nota?: string): GastoEnAlerta => ({
  id: g.id,
  fecha: g.fecha,
  detalle: g.detalle,
  monto: g.monto,
  ...(nota ? { nota } : {}),
});
const suma = (gs: { monto: number }[]): number => Math.round(gs.reduce((s, g) => s + g.monto, 0) * 100) / 100;

export interface EntradaCaja {
  gastosMes: GastoAlerta[];
  gastosPrevios: GastoAlerta[][];
  saldo: number;
  limite: number;
  vocabulario: VocabularioActivos;
}

export const evaluarCaja = (e: EntradaCaja): AlertaCaja[] => {
  const alertas: AlertaCaja[] = [];

  if (e.saldo < 0) {
    alertas.push({
      codigo: 'SALDO_NEGATIVO',
      nivel: 'ROJO',
      titulo: 'Saldo en contra',
      detalle: `La caja quedó con ${bs(e.saldo)}`,
      gastos: [],
    });
  } else if (e.saldo < SALDO_MINIMO) {
    alertas.push({
      codigo: 'SALDO_BAJO',
      nivel: 'AMBAR',
      titulo: `Saldo menor a ${bs(SALDO_MINIMO)}`,
      detalle: `Quedan ${bs(e.saldo)}`,
      gastos: [],
    });
  }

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

  const activos: GastoEnAlerta[] = [];
  for (const g of e.gastosMes) {
    const coincidencias = palabras(g.detalle).filter((p) => e.vocabulario.has(p));
    if (coincidencias.length)
      activos.push(resumen(g, `parece: ${e.vocabulario.get(coincidencias[0])} · palabra "${coincidencias[0]}"`));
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
    const todosLosMeses =
      gruposPrevios.length === MESES_HABITUAL &&
      gruposPrevios.every((gs) => gs.some((x) => jaccard(x.base, grupo.base) >= PARECIDO_MINIMO));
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
