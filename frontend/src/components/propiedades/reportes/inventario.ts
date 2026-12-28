import { cant } from '../dominio/format';
import { kardexDeItem, movimientosDeItem, TEXTO_KARDEX, type FilaKardex, type TipoKardex } from '../dominio/kardex';
import type { ColumnaReporte, FilaReporte, ModeloReporte } from '../../reportes/modelo';
import type { Item } from '../types';
import {
  bsTexto,
  contexto,
  cumple,
  cumpleTexto,
  dentro,
  idsDe,
  nombreArchivo,
  periodoTexto,
  r2,
  r3,
  sinCero,
  textoFiltro,
  totalesDe,
  unico,
  unir,
  valores,
  type F,
  type P,
} from './comun';

const TEXTO_CLASE: Record<string, string> = { consumible: 'Consumibles', herramienta: 'Herramientas' };

export const reporteMovimientos = (p: P, f: F): ModeloReporte => {
  const c = contexto(p, f);
  const itemSel = idsDe(f.itemId);
  const depSel = idsDe(f.depositoId);
  const itemId = unico(itemSel);
  const depId = unico(depSel);
  const conSaldo = itemId != null && (depSel == null || depId != null);
  const items = p.e.items.filter((i) => cumple(itemSel, i.id) && cumpleTexto(f.clase, i.clase));

  type Mov = Omit<FilaKardex, 'saldo'> & { saldo: number | null; item: Item };
  const todos: Mov[] = [];
  items.forEach((item) => {
    const movs: (Omit<FilaKardex, 'saldo'> & { saldo: number | null })[] = conSaldo
      ? kardexDeItem(p, item.id, depId).filas
      : movimientosDeItem(p, item.id)
          .filter((x) => cumple(depSel, x.depositoId))
          .map((x) => ({ ...x, saldo: null as number | null }));
    movs.forEach((x) => todos.push({ ...x, item }));
  });
  const vistos = todos
    .filter(
      (x) =>
        dentro(f, x.fecha) &&
        c.depEnAlcance(x.depositoId) &&
        cumpleTexto(f.tipo, x.tipo) &&
        c.coincide(x.item.nombre, x.item.codigo, x.detalle, x.documento),
    )
    .sort(
      (a, b) =>
        (conSaldo ? a.fecha.localeCompare(b.fecha) : b.fecha.localeCompare(a.fecha)) ||
        a.clave.localeCompare(b.clave, undefined, { numeric: true }),
    );

  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha' },
    { titulo: 'Movimiento', peso: 2.2 },
    { titulo: 'Documento', peso: 1.5, ocultarMovil: true },
    { titulo: 'Ítem', peso: 3 },
    { titulo: 'Unidad', peso: 1, ocultarMovil: true },
    { titulo: 'Depósito', peso: 2, ocultarMovil: true },
    { titulo: 'Entra', tipo: 'decimal' },
    { titulo: 'Sale', tipo: 'decimal' },
    ...(conSaldo ? [{ titulo: 'Saldo', tipo: 'decimal' as const }] : []),
    { titulo: 'Detalle', peso: 4.5, ancho: 46 },
    ...(c.costos
      ? [
          { titulo: 'Costo unit.', tipo: 'bs' as const, ocultarMovil: true },
          { titulo: 'Valor', tipo: 'bs' as const },
        ]
      : []),
  ];
  const filas: FilaReporte[] = vistos.map((x) => {
    const valor = x.tipo === 'entrada' && x.costoUnit != null ? r2(x.entra * x.costoUnit) : null;
    return {
      id: x.clave + x.item.id,
      celdas: [
        x.fecha,
        TEXTO_KARDEX[x.tipo],
        x.documento,
        x.item.nombre,
        c.unidadItem(x.item.id),
        c.nombreDeposito(x.depositoId),
        sinCero(x.entra),
        sinCero(x.sale),
        ...(conSaldo ? [x.saldo] : []),
        x.detalle,
        ...(c.costos ? [x.costoUnit, valor] : []),
      ],
    };
  });

  const iEntra = 6;
  const iValor = columnas.length - 1;
  const sumas = [...(conSaldo ? [iEntra, iEntra + 1] : []), ...(c.costos ? [iValor] : [])];
  const cuenta = (...t: TipoKardex[]) => vistos.filter((x) => t.includes(x.tipo)).length;
  const unidad = itemId != null ? c.unidadItem(itemId) : '';
  const entro = r3(vistos.reduce((s, x) => s + x.entra, 0));
  const salio = r3(vistos.reduce((s, x) => s + x.sale, 0));
  return {
    titulo: 'Movimientos de ítems',
    periodo: periodoTexto(f),
    filtros: [
      c.textoPropiedad,
      textoFiltro('Ítems', [...(itemSel ?? [])].map(c.nombreItem)),
      textoFiltro(
        'Clase',
        valores(f.clase).map((v) => TEXTO_CLASE[v]),
      ),
      textoFiltro('Depósitos', [...(depSel ?? [])].map(c.nombreDeposito)),
      textoFiltro(
        'Movimiento',
        valores(f.tipo).map((v) => TEXTO_KARDEX[v as TipoKardex]),
      ),
      f.q ? `Búsqueda: ${f.q}` : null,
    ].filter(Boolean) as string[],
    resumen: [
      { etiqueta: 'Movimientos', valor: String(vistos.length) },
      { etiqueta: 'Entradas', valor: String(cuenta('entrada')) },
      { etiqueta: 'Salidas y cargas', valor: String(cuenta('salida', 'carga')) },
      {
        etiqueta: 'Otros (traspasos, ajustes…)',
        valor: String(cuenta('devolucion', 'traspaso', 'ajuste', 'incidente')),
      },
      ...(conSaldo
        ? [
            { etiqueta: 'Entró', valor: `${cant(entro)} ${unidad}`.trim() },
            { etiqueta: 'Salió', valor: `${cant(salio)} ${unidad}`.trim() },
          ]
        : []),
    ],
    columnas,
    filas,
    totales: totalesDe(columnas.length, filas, sumas),
    archivo: nombreArchivo('movimientos-items', f),
  };
};

export const reporteEntradas = (p: P, f: F): ModeloReporte => {
  const c = contexto(p, f);
  const itemSel = idsDe(f.itemId);
  const depSel = idsDe(f.depositoId);
  const provSel = idsDe(f.proveedorId);
  const itemId = unico(itemSel);
  const filas: FilaReporte[] = [];
  const docs = new Set<number>();
  let total = 0;
  let porPagar = 0;
  [...p.e.entradas]
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)
    .forEach((x) => {
      if (!dentro(f, x.fecha) || !c.depEnAlcance(x.depositoId)) return;
      if (!cumple(depSel, x.depositoId)) return;
      if (provSel && !(x.proveedorId != null && provSel.has(x.proveedorId))) return;
      if (!cumpleTexto(f.condicion, x.condicion)) return;
      if (!cumpleTexto(f.pago, x.pagada ? 'si' : 'no')) return;
      const prov = x.proveedorId
        ? (p.e.proveedores.find((q) => q.id === x.proveedorId)?.nombre ?? '—')
        : 'Sin proveedor';
      x.items.forEach((l, i) => {
        const item = c.items.get(l.itemId);
        if (!item || !cumple(itemSel, item.id) || !cumpleTexto(f.clase, item.clase)) return;
        if (!c.coincide(prov, x.numero, x.nroDocumento, item.nombre, item.codigo)) return;
        const t = r2(l.cantidad * l.costoUnit);
        docs.add(x.id);
        total += t;
        if (!x.pagada) porPagar += t;
        filas.push({
          id: `${x.id}-${i}`,
          celdas: [
            x.fecha,
            x.numero,
            prov,
            x.nroDocumento || null,
            ...(c.costos
              ? [x.condicion === 'credito' ? 'Crédito' : 'Contado', x.pagada ? 'Pagada' : 'Por pagar', x.vence]
              : []),
            c.nombreDeposito(x.depositoId),
            item.nombre,
            c.unidadItem(item.id),
            l.cantidad,
            ...(c.costos ? [l.costoUnit, t] : []),
          ],
        });
      });
    });
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha' },
    { titulo: 'N.º', peso: 1.4 },
    { titulo: 'Proveedor', peso: 3 },
    { titulo: 'Documento', peso: 1.6, ocultarMovil: true },
    ...(c.costos
      ? [
          { titulo: 'Condición', peso: 1.3 },
          { titulo: 'Pago', peso: 1.3 },
          { titulo: 'Vence', tipo: 'fecha' as const, ocultarMovil: true },
        ]
      : []),
    { titulo: 'Depósito', peso: 2, ocultarMovil: true },
    { titulo: 'Ítem', peso: 3 },
    { titulo: 'Unidad', peso: 1, ocultarMovil: true },
    { titulo: 'Cantidad', tipo: 'decimal' },
    ...(c.costos
      ? [
          { titulo: 'Costo unit.', tipo: 'bs' as const, ocultarMovil: true },
          { titulo: 'Total', tipo: 'bs' as const },
        ]
      : []),
  ];
  const iCant = columnas.findIndex((x) => x.titulo === 'Cantidad');
  const sumas = [...(itemId != null ? [iCant] : []), ...(c.costos ? [columnas.length - 1] : [])];
  return {
    titulo: 'Entradas',
    periodo: periodoTexto(f),
    filtros: [
      c.textoPropiedad,
      textoFiltro('Ítems', [...(itemSel ?? [])].map(c.nombreItem)),
      textoFiltro(
        'Clase',
        valores(f.clase).map((v) => TEXTO_CLASE[v]),
      ),
      textoFiltro('Depósitos', [...(depSel ?? [])].map(c.nombreDeposito)),
      textoFiltro(
        'Proveedores',
        [...(provSel ?? [])].map((id) => p.e.proveedores.find((q) => q.id === id)?.nombre),
      ),
      textoFiltro(
        'Condición',
        valores(f.condicion).map((v) => (v === 'credito' ? 'Crédito' : 'Contado')),
      ),
      textoFiltro(
        'Pago',
        valores(f.pago).map((v) => (v === 'si' ? 'Pagadas' : 'Por pagar')),
      ),
      f.q ? `Búsqueda: ${f.q}` : null,
    ].filter(Boolean) as string[],
    resumen: [
      { etiqueta: 'Entradas', valor: String(docs.size) },
      { etiqueta: 'Ítems recibidos', valor: String(filas.length) },
      ...(c.costos
        ? [
            { etiqueta: 'Total comprado', valor: bsTexto(r2(total)) },
            { etiqueta: 'Por pagar', valor: bsTexto(r2(porPagar)) },
          ]
        : []),
    ],
    columnas,
    filas,
    totales: totalesDe(columnas.length, filas, sumas),
    archivo: nombreArchivo('entradas', f),
  };
};

export const reporteSalidas = (p: P, f: F): ModeloReporte => {
  const c = contexto(p, f);
  const itemSel = idsDe(f.itemId);
  const depSel = idsDe(f.depositoId);
  const equipoSel = idsDe(f.equipoId);
  const loteSel = idsDe(f.loteId);
  const itemId = unico(itemSel);
  const filas: FilaReporte[] = [];
  const docs = new Set<number>();
  const anuladas = new Set<number>();
  let valorTotal = 0;
  [...p.e.salidas]
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)
    .forEach((s) => {
      if (!dentro(f, s.fecha) || !c.depEnAlcance(s.depositoId)) return;
      if (!cumple(depSel, s.depositoId)) return;
      if (!cumpleTexto(f.estado, s.estado)) return;
      if (!cumpleTexto(f.destino, s.destino)) return;
      if (equipoSel && !(s.equipoId != null && equipoSel.has(s.equipoId))) return;
      if (loteSel && !(s.loteId != null && loteSel.has(s.loteId))) return;
      if (!c.laborOk(s.labor)) return;
      const mant = p.e.mantenimientos.find((m) => m.salidaId === s.id);
      const para = mant
        ? `Mantenimiento de ${c.codigoEquipo(mant.equipoId) || 'equipo'}`
        : s.destino === 'campamento'
          ? unir('Campamento', s.nota)
          : c.codigoEquipo(s.equipoId) || '—';
      const quien = s.entregadoA || (s.personaId != null ? p.operador(s.personaId) : p.persona(s.responsableId));
      const anulada = s.estado === 'anulada';
      s.items.forEach((l, i) => {
        const item = c.items.get(l.itemId);
        if (!item || !cumple(itemSel, item.id) || !cumpleTexto(f.clase, item.clase)) return;
        if (!c.coincide(s.numero, quien, para, s.labor, c.codigoLote(s.loteId), item.nombre, item.codigo)) return;
        const valor = r2((l.cantidad - l.devuelto) * c.costoDe(item.id));
        if (anulada) anuladas.add(s.id);
        else {
          docs.add(s.id);
          valorTotal += valor;
        }
        filas.push({
          id: `${s.id}-${i}`,
          anulada,
          celdas: [
            s.fecha,
            s.numero,
            anulada ? 'Anulada' : 'Emitida',
            c.nombreDeposito(s.depositoId),
            quien === '—' ? '' : quien,
            para,
            c.codigoLote(s.loteId) || null,
            s.labor || null,
            item.nombre,
            c.unidadItem(item.id),
            l.cantidad,
            sinCero(l.devuelto),
            ...(c.costos ? [anulada ? null : valor] : []),
          ],
        });
      });
    });
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha' },
    { titulo: 'N.º', peso: 1.4 },
    { titulo: 'Estado', peso: 1.3 },
    { titulo: 'Depósito', peso: 2, ocultarMovil: true },
    { titulo: 'Entregado a', peso: 2.4 },
    { titulo: 'Para', peso: 2.2 },
    { titulo: 'Lote', peso: 1.2 },
    { titulo: 'Labor', peso: 1.8 },
    { titulo: 'Ítem', peso: 3 },
    { titulo: 'Unidad', peso: 1, ocultarMovil: true },
    { titulo: 'Cantidad', tipo: 'decimal' },
    { titulo: 'Devuelto', tipo: 'decimal' },
    ...(c.costos ? [{ titulo: 'Valor est.', tipo: 'bs' as const }] : []),
  ];
  const sumas = [...(itemId != null ? [10, 11] : []), ...(c.costos ? [columnas.length - 1] : [])];
  return {
    titulo: 'Salidas',
    periodo: periodoTexto(f),
    filtros: [
      c.textoPropiedad,
      textoFiltro('Ítems', [...(itemSel ?? [])].map(c.nombreItem)),
      textoFiltro(
        'Clase',
        valores(f.clase).map((v) => TEXTO_CLASE[v]),
      ),
      textoFiltro('Depósitos', [...(depSel ?? [])].map(c.nombreDeposito)),
      textoFiltro(
        'Destino',
        valores(f.destino).map((v) => (v === 'equipo' ? 'Equipo' : 'Campamento')),
      ),
      textoFiltro('Equipos', [...(equipoSel ?? [])].map(c.codigoEquipo)),
      textoFiltro('Lotes', [...(loteSel ?? [])].map(c.codigoLote)),
      textoFiltro('Labor', valores(f.labor)),
      textoFiltro(
        'Estado',
        valores(f.estado).map((v) => (v === 'anulada' ? 'Anuladas' : 'Emitidas')),
      ),
      f.q ? `Búsqueda: ${f.q}` : null,
    ].filter(Boolean) as string[],
    resumen: [
      { etiqueta: 'Salidas emitidas', valor: String(docs.size) },
      { etiqueta: 'Ítems entregados', valor: String(filas.filter((x) => !x.anulada).length) },
      { etiqueta: 'Salidas anuladas', valor: String(anuladas.size) },
      ...(c.costos ? [{ etiqueta: 'Valor estimado', valor: bsTexto(r2(valorTotal)) }] : []),
    ],
    columnas,
    filas,
    totales: totalesDe(columnas.length, filas, sumas),
    archivo: nombreArchivo('salidas', f),
  };
};
