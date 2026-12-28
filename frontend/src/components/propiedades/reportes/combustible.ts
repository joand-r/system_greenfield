import { cant } from '../dominio/format';
import { esCombustible, esTanque, tramoCarga } from '../../../services/propiedades/store';
import type { ColumnaReporte, FilaReporte, ModeloReporte } from '../../reportes/modelo';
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
  periodoTexto,
  r2,
  r3,
  sinCero,
  textoFiltro,
  totalesDe,
  valores,
  type F,
  type P,
} from './comun';

export const reporteCombustible = (p: P, f: F): ModeloReporte => {
  const c = contexto(p, f);
  const vista = f.vista || 'cargas';
  const equipoSel = idsDe(f.equipoId);
  const operadorSel = idsDe(f.operadorId);
  const depSel = idsDe(f.depositoId);
  const loteSel = idsDe(f.loteId);

  const cargas = [...p.e.cargas]
    .filter((g) => {
      const q = c.equipos.get(g.equipoId);
      if (!q || !c.enAlcance(q.propiedadId) || !dentro(f, g.fecha)) return false;
      if (!cumple(equipoSel, g.equipoId)) return false;
      if (operadorSel && !(g.operadorId != null && operadorSel.has(g.operadorId))) return false;
      if (!cumple(depSel, g.depositoId)) return false;
      if (loteSel && !(g.loteId != null && loteSel.has(g.loteId))) return false;
      if (!cumpleTexto(f.lleno, g.tanqueLleno ? 'si' : 'no')) return false;
      if (!c.laborOk(g.labor)) return false;
      return c.coincide(
        q.codigo,
        q.nombre,
        g.operadorId != null ? p.operador(g.operadorId) : '',
        c.nombreDeposito(g.depositoId),
        c.codigoLote(g.loteId),
        g.labor,
      );
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  const litros = r3(cargas.reduce((t, g) => t + g.litros, 0));
  const valorDe = (itemId: number, l: number) => r2(l * c.costoDe(itemId));
  const filtros = [
    c.textoPropiedad,
    textoFiltro('Equipos', [...(equipoSel ?? [])].map(c.codigoEquipo)),
    textoFiltro(
      'Operadores',
      [...(operadorSel ?? [])].map((id) => p.operador(id)),
    ),
    textoFiltro('Tanques', [...(depSel ?? [])].map(c.nombreDeposito)),
    textoFiltro('Lotes', [...(loteSel ?? [])].map(c.codigoLote)),
    textoFiltro('Labor', valores(f.labor)),
    textoFiltro(
      'Tanque lleno',
      valores(f.lleno).map((v) => (v === 'si' ? 'Sí' : 'No')),
    ),
    f.q ? `Búsqueda: ${f.q}` : null,
  ].filter(Boolean) as string[];
  const periodo = periodoTexto(f);

  if (vista === 'tanques') {
    const combustibles = p.e.items.filter((i) => esCombustible(p.e, i));
    const ids = new Set(combustibles.map((i) => i.id));
    const tanques = p.e.depositos.filter((d) => esTanque(p.e, d) && c.enAlcance(d.propiedadId) && cumple(depSel, d.id));
    const columnas: ColumnaReporte[] = [
      { titulo: 'Tanque', peso: 2.6 },
      { titulo: 'Propiedad', peso: 2 },
      { titulo: 'Capacidad (L)', tipo: 'decimal' },
      { titulo: 'Compras (L)', tipo: 'decimal' },
      { titulo: 'Traspasos (L)', tipo: 'decimal' },
      { titulo: 'Cargado a equipos (L)', tipo: 'decimal' },
      { titulo: 'Otras salidas (L)', tipo: 'decimal' },
      { titulo: 'Ajustes (L)', tipo: 'decimal' },
      { titulo: 'Saldo actual (L)', tipo: 'decimal' },
      ...(c.costos ? [{ titulo: 'Compras (Bs)', tipo: 'bs' as const }] : []),
    ];
    const filas: FilaReporte[] = tanques
      .filter((d) => c.coincide(d.nombre, d.codigo))
      .map((d) => {
        let compras = 0;
        let bsCompras = 0;
        p.e.entradas.forEach(
          (x) =>
            x.depositoId === d.id &&
            dentro(f, x.fecha) &&
            x.items.forEach(
              (l) => ids.has(l.itemId) && ((compras += l.cantidad), (bsCompras += l.cantidad * l.costoUnit)),
            ),
        );
        let traspasos = 0;
        p.e.traspasos.forEach(
          (t) =>
            dentro(f, t.fecha) &&
            t.items.forEach(
              (l) =>
                ids.has(l.itemId) &&
                (t.destinoId === d.id && (traspasos += l.cantidad), t.origenId === d.id && (traspasos -= l.cantidad)),
            ),
        );
        const cargado = p.e.cargas
          .filter((g) => g.depositoId === d.id && dentro(f, g.fecha))
          .reduce((t, g) => t + g.litros, 0);
        let otras = 0;
        p.e.salidas.forEach(
          (s) =>
            s.estado === 'emitida' &&
            s.depositoId === d.id &&
            dentro(f, s.fecha) &&
            s.items.forEach((l) => ids.has(l.itemId) && (otras += l.cantidad - l.devuelto)),
        );
        const ajustes = p.e.ajustes
          .filter((a) => a.depositoId === d.id && ids.has(a.itemId) && dentro(f, a.fecha))
          .reduce((t, a) => t + a.cantidad, 0);
        const saldo = combustibles.reduce((t, i) => t + p.stockDe(d.id, i.id), 0);
        return {
          id: String(d.id),
          celdas: [
            d.nombre,
            c.propiedadDe(d.propiedadId),
            d.capacidadL,
            sinCero(r3(compras)),
            sinCero(r3(traspasos)),
            sinCero(r3(cargado)),
            sinCero(r3(otras)),
            sinCero(r3(ajustes)),
            r3(saldo),
            ...(c.costos ? [sinCero(r2(bsCompras))] : []),
          ],
        };
      });
    const col = (i: number) => r3(filas.reduce((t, x) => t + ((x.celdas[i] as number | null) ?? 0), 0));
    return {
      titulo: 'Combustible · Por tanque',
      periodo,
      filtros,
      resumen: [
        { etiqueta: 'Tanques', valor: String(filas.length) },
        { etiqueta: 'Compras', valor: litrosTexto(col(3)) },
        { etiqueta: 'Cargado a equipos', valor: litrosTexto(col(5)) },
        { etiqueta: 'Saldo actual', valor: litrosTexto(col(8)) },
      ],
      columnas,
      filas,
      totales: totalesDe(columnas.length, filas, [3, 4, 5, 6, 7, 8, ...(c.costos ? [9] : [])]),
      archivo: nombreArchivo('combustible-tanques', f),
    };
  }

  if (vista === 'equipos') {
    const porEquipo = new Map<number, typeof cargas>();
    cargas.forEach((g) => porEquipo.set(g.equipoId, [...(porEquipo.get(g.equipoId) ?? []), g]));
    const columnas: ColumnaReporte[] = [
      { titulo: 'Equipo', peso: 3.4 },
      { titulo: 'Cargas', tipo: 'entero' },
      { titulo: 'Litros', tipo: 'decimal' },
      { titulo: 'Recorrido o trabajo', tipo: 'decimal' },
      { titulo: 'Medidor', peso: 1 },
      { titulo: 'Rendimiento', peso: 1.8 },
      { titulo: 'Referencia', peso: 1.6 },
      { titulo: 'Última carga', tipo: 'fecha' },
      ...(c.costos ? [{ titulo: 'Valor (Bs)', tipo: 'bs' as const }] : []),
    ];
    const filas: FilaReporte[] = [...porEquipo.entries()]
      .map(([id, lista]) => {
        const q = c.equipos.get(id)!;
        let lit = 0;
        let rec = 0;
        lista.forEach((g) => {
          const t = tramoCarga(p.e, g);
          if (t) {
            lit += t.litros;
            rec += t.recorrido;
          }
        });
        const unidad = q.tipoMedidor === 'horas' ? 'L/h' : 'L/100 km';
        const rend = rec > 0 ? (q.tipoMedidor === 'horas' ? lit / rec : (lit / rec) * 100) : null;
        return {
          id: String(id),
          celdas: [
            `${q.codigo} · ${q.nombre}`,
            lista.length,
            r3(lista.reduce((t, g) => t + g.litros, 0)),
            rec > 0 ? r3(rec) : null,
            medidor(q.tipoMedidor),
            rend != null ? `${cant(rend)} ${unidad}` : null,
            q.consumoRef ? `${cant(q.consumoRef)} ${unidad}` : null,
            lista[0].fecha,
            ...(c.costos ? [r2(lista.reduce((t, g) => t + valorDe(g.itemId, g.litros), 0))] : []),
          ],
        };
      })
      .sort((a, b) => String(a.celdas[0]).localeCompare(String(b.celdas[0]), 'es', { numeric: true }));
    return {
      titulo: 'Combustible · Por equipo',
      periodo,
      filtros,
      resumen: [
        { etiqueta: 'Equipos', valor: String(filas.length) },
        { etiqueta: 'Cargas', valor: String(cargas.length) },
        { etiqueta: 'Litros cargados', valor: litrosTexto(litros) },
        ...(c.costos
          ? [{ etiqueta: 'Valor', valor: bsTexto(r2(cargas.reduce((t, g) => t + valorDe(g.itemId, g.litros), 0))) }]
          : []),
      ],
      columnas,
      filas,
      totales: totalesDe(columnas.length, filas, [1, 2, ...(c.costos ? [8] : [])]),
      archivo: nombreArchivo('combustible-equipos', f),
    };
  }

  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha' },
    { titulo: 'Equipo', peso: 3 },
    { titulo: 'Operador', peso: 2.4 },
    { titulo: 'Tanque', peso: 2.2 },
    { titulo: 'Litros', tipo: 'decimal' },
    { titulo: 'Lectura', tipo: 'decimal' },
    { titulo: 'Medidor', peso: 1 },
    { titulo: 'Lleno', peso: 1 },
    { titulo: 'Rendimiento', peso: 1.8 },
    { titulo: 'Lote', peso: 1.2 },
    { titulo: 'Labor', peso: 2 },
    ...(c.costos ? [{ titulo: 'Valor (Bs)', tipo: 'bs' as const }] : []),
  ];
  const filas: FilaReporte[] = cargas.map((g) => {
    const q = c.equipos.get(g.equipoId)!;
    const t = tramoCarga(p.e, g);
    return {
      id: String(g.id),
      celdas: [
        g.fecha,
        `${q.codigo} · ${q.nombre}`,
        g.operadorId != null ? p.operador(g.operadorId) : null,
        c.nombreDeposito(g.depositoId),
        g.litros,
        g.lectura,
        medidor(q.tipoMedidor),
        g.tanqueLleno ? 'Sí' : 'No',
        t ? `${cant(t.valor)} ${t.unidad}` : !g.tanqueLleno ? 'Tanque no lleno' : null,
        c.codigoLote(g.loteId) || null,
        g.labor || null,
        ...(c.costos ? [valorDe(g.itemId, g.litros)] : []),
      ],
    };
  });
  return {
    titulo: 'Combustible · Cargas',
    periodo,
    filtros,
    resumen: [
      { etiqueta: 'Cargas', valor: String(cargas.length) },
      { etiqueta: 'Litros cargados', valor: litrosTexto(litros) },
      { etiqueta: 'Equipos', valor: String(new Set(cargas.map((g) => g.equipoId)).size) },
      ...(c.costos
        ? [{ etiqueta: 'Valor', valor: bsTexto(r2(cargas.reduce((t, g) => t + valorDe(g.itemId, g.litros), 0))) }]
        : []),
    ],
    columnas,
    filas,
    totales: totalesDe(columnas.length, filas, [4, ...(c.costos ? [11] : [])]),
    archivo: nombreArchivo('combustible-cargas', f),
  };
};
