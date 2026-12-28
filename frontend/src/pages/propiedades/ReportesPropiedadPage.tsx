import React, { useEffect, useMemo, useState } from 'react';
import { VscArrowDown, VscArrowSwap, VscArrowUp, VscGraph, VscSymbolField } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaTractorSolid } from 'react-icons/lia';
import type { IconType } from 'react-icons';
import { PaginaProp } from '../../components/propiedades/comunes';
import { LineaTiempoReporte } from '../../components/propiedades/reportes/LineaTiempoReporte';
import {
  armarReporte,
  FILTROS_VACIOS,
  REPORTES,
  type ClaveFiltro,
  type ClaveReporte,
  type FiltrosReporte,
} from '../../components/propiedades/reportes';
import { usePeriodo } from '../../components/reportes/Periodo';
import { AccionesReporte, PanelReportes, type FiltroUI } from '../../components/reportes/PanelReportes';
import { valores } from '../../components/reportes/filtros';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { ordenarLotes } from '../../components/propiedades/types';

const ICONO: Record<ClaveReporte, IconType> = {
  movimientos: VscArrowSwap,
  entradas: VscArrowDown,
  salidas: VscArrowUp,
  equipos: LiaTractorSolid,
  lotes: VscSymbolField,
  combustible: LiaGasPumpSolid,
};

type Estado = Omit<FiltrosReporte, 'desde' | 'hasta' | 'campanaId'>;

export const ReportesPropiedadPage: React.FC = () => {
  const p = usePropiedades();
  const [clave, setClave] = useState<ClaveReporte>('movimientos');
  const def = REPORTES.find((r) => r.clave === clave)!;
  const periodo = usePeriodo(
    '30',
    p.e.campanas.map((x) => ({
      id: x.id,
      nombre: x.nombre,
      inicio: x.inicio,
      fin: x.fin ?? null,
      abierta: x.estado === 'abierta',
    })),
  );
  const rango = periodo.rango;
  const [fl, setFl] = useState<Estado>({ ...FILTROS_VACIOS, vista: '' });
  const [equipoAbierto, setEquipoAbierto] = useState<number | null>(null);
  useEffect(() => {
    document.title = 'Reportes | Propiedades';
  }, []);

  const campanaId = clave === 'lotes' && periodo.periodo === 'campana' ? periodo.campanaId : '';
  const elegirReporte = (k: ClaveReporte) => {
    setClave(k);
    const d = REPORTES.find((r) => r.clave === k)!;
    setFl((a) => ({ ...FILTROS_VACIOS, propiedadId: a.propiedadId, q: a.q, vista: d.vistas?.[0].valor ?? '' }));
  };
  const poner = (campo: keyof Estado, valor: string) => setFl((a) => ({ ...a, [campo]: valor }) as Estado);
  const vista = fl.vista || def.vistas?.[0].valor || '';

  const modelo = useMemo(
    () => armarReporte(clave, p, { ...fl, ...rango, campanaId, vista }),
    [clave, p.e, p.puede.costos, p.visibles, fl, rango, campanaId],
  );

  const enAlcance = (id: number) => p.enVisibles(id) && (fl.propiedadId === '' || Number(fl.propiedadId) === id);
  const opciones = useMemo((): Record<
    ClaveFiltro,
    { campo: keyof Estado; etiqueta: string; todos: string; lista: { valor: string; texto: string }[] }
  > => {
    const labores = new Set<string>(p.valores('labor').map((x) => x.nombre));
    [...p.e.salidas, ...p.e.cargas, ...p.e.bitacora].forEach((x) => x.labor?.trim() && labores.add(x.labor.trim()));
    const depositos = p.e.depositos.filter((d) => enAlcance(d.propiedadId));
    const esComb = clave === 'combustible';
    const clases = valores(fl.clase);
    return {
      item: {
        campo: 'itemId',
        etiqueta: 'Ítems',
        todos: 'Todos los ítems',
        lista: p.e.items
          .filter((i) => i.activo && (!clases.length || clases.includes(i.clase)))
          .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
          .map((i) => ({ valor: String(i.id), texto: `${i.codigo} · ${i.nombre}` })),
      },
      clase: {
        campo: 'clase',
        etiqueta: 'Clase',
        todos: 'Consumibles y herramientas',
        lista: [
          { valor: 'consumible', texto: 'Consumibles' },
          { valor: 'herramienta', texto: 'Herramientas' },
        ],
      },
      deposito: {
        campo: 'depositoId',
        etiqueta: esComb ? 'Tanques' : 'Depósitos',
        todos: esComb ? 'Todos los tanques' : 'Todos los depósitos',
        lista: (esComb ? depositos.filter((d) => /tanque/i.test(p.lista(d.tipoId))) : depositos).map((d) => ({
          valor: String(d.id),
          texto: d.nombre,
        })),
      },
      tipo: {
        campo: 'tipo',
        etiqueta: def.tipos?.etiqueta ?? 'Tipo',
        todos: `Todos los ${(def.tipos?.etiqueta ?? 'tipos').toLowerCase()}s`,
        lista: def.tipos?.opciones ?? [],
      },
      proveedor: {
        campo: 'proveedorId',
        etiqueta: 'Proveedores',
        todos: 'Todos los proveedores',
        lista: p.e.proveedores.map((x) => ({ valor: String(x.id), texto: x.nombre })),
      },
      condicion: {
        campo: 'condicion',
        etiqueta: 'Condición',
        todos: 'Contado y crédito',
        lista: [
          { valor: 'contado', texto: 'Contado' },
          { valor: 'credito', texto: 'Crédito' },
        ],
      },
      pago: {
        campo: 'pago',
        etiqueta: 'Pago',
        todos: 'Pagadas y por pagar',
        lista: [
          { valor: 'si', texto: 'Pagadas' },
          { valor: 'no', texto: 'Por pagar' },
        ],
      },
      destino: {
        campo: 'destino',
        etiqueta: 'Destino',
        todos: 'Equipo y campamento',
        lista: [
          { valor: 'equipo', texto: 'A un equipo' },
          { valor: 'campamento', texto: 'Al campamento' },
        ],
      },
      estado: {
        campo: 'estado',
        etiqueta: 'Estado',
        todos: 'Emitidas y anuladas',
        lista: [
          { valor: 'emitida', texto: 'Emitidas' },
          { valor: 'anulada', texto: 'Anuladas' },
        ],
      },
      equipo: {
        campo: 'equipoId',
        etiqueta: 'Equipos',
        todos: 'Todos los equipos',
        lista: p.e.equipos
          .filter((q) => enAlcance(q.propiedadId))
          .map((q) => ({ valor: String(q.id), texto: `${q.codigo} · ${q.nombre}` })),
      },
      lote: {
        campo: 'loteId',
        etiqueta: 'Lotes',
        todos: 'Todos los lotes',
        lista: ordenarLotes(p.e.lotes.filter((l) => enAlcance(l.propiedadId))).map((l) => ({
          valor: String(l.id),
          texto: l.padreId != null ? `— ${l.codigo}` : l.codigo,
        })),
      },
      labor: {
        campo: 'labor',
        etiqueta: 'Labor',
        todos: 'Todas las labores',
        lista: [...labores].sort((a, b) => a.localeCompare(b, 'es')).map((x) => ({ valor: x, texto: x })),
      },
      operador: {
        campo: 'operadorId',
        etiqueta: 'Operadores',
        todos: 'Todos los operadores',
        lista: p.e.personas
          .filter((x) => x.tipo === 'operador' && (x.propiedadId == null || enAlcance(x.propiedadId)))
          .map((x) => ({ valor: String(x.id), texto: x.nombre })),
      },
      lleno: {
        campo: 'lleno',
        etiqueta: 'Tanque lleno',
        todos: 'Con tanque lleno o no',
        lista: [
          { valor: 'si', texto: 'Tanque lleno' },
          { valor: 'no', texto: 'Tanque no lleno' },
        ],
      },
    };
  }, [clave, p.e, p.visibles, fl.propiedadId, fl.clase]);

  const filtrosVisibles: ClaveFiltro[] = clave === 'combustible' && vista === 'tanques' ? ['deposito'] : def.filtros;
  const filtros: FiltroUI[] = [
    {
      clave: 'propiedad',
      etiqueta: 'Propiedad',
      todos: 'Todas las propiedades',
      opciones: p.visibles.map((x) => ({ valor: String(x.id), texto: x.nombre })),
      valor: fl.propiedadId,
      onChange: (v) => poner('propiedadId', v),
      unica: true,
    },
    ...filtrosVisibles.map((k): FiltroUI => {
      const o = opciones[k];
      return {
        clave: k,
        etiqueta: o.etiqueta,
        todos: o.todos,
        opciones: o.lista,
        valor: String(fl[o.campo] ?? ''),
        onChange: (v) => poner(o.campo, v),
      };
    }),
  ];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Reportes"
      icono={VscGraph}
      meta={`${modelo.filas.length} fila${modelo.filas.length === 1 ? '' : 's'}`}
      acciones={<AccionesReporte modelo={modelo} />}
    >
      <PanelReportes
        tipos={REPORTES.map((r) => ({ clave: r.clave, titulo: r.titulo, icono: ICONO[r.clave] }))}
        tipo={clave}
        onTipo={(k) => elegirReporte(k as ClaveReporte)}
        vistas={def.vistas}
        vista={vista}
        onVista={(v) => poner('vista', v)}
        periodo={periodo}
        filtros={filtros}
        q={fl.q}
        onQ={(v) => poner('q', v)}
        onLimpiar={() => setFl((a) => ({ ...FILTROS_VACIOS, vista: a.vista }))}
        modelo={modelo}
        onFila={clave === 'equipos' && vista === 'resumen' ? (f) => setEquipoAbierto(Number(f.id)) : undefined}
      />
      <LineaTiempoReporte
        p={p}
        filtros={{ ...fl, ...rango, campanaId: '' }}
        equipoId={equipoAbierto}
        onClose={() => setEquipoAbierto(null)}
      />
    </PaginaProp>
  );
};

export default ReportesPropiedadPage;
