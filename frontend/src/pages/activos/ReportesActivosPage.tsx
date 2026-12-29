import React, { useEffect, useMemo, useState } from 'react';
import { VscArchive, VscArrowSwap, VscGraph, VscPackage } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { usePeriodo } from '../../components/reportes/Periodo';
import { AccionesReporte, PanelReportes, type FiltroUI } from '../../components/reportes/PanelReportes';
import {
  armarReporte,
  defFiltros,
  FILTROS_VACIOS,
  REPORTES,
  type ClaveReporte,
  type FiltrosReporte,
} from '../../components/activos/reportes/armar';
import { useDatosActivos } from '../../components/activos/reportes/datos';
import type { ModeloReporte } from '../../components/reportes/modelo';

const ICONO: Record<ClaveReporte, IconType> = {
  resumen: VscGraph,
  inventario: VscPackage,
  movimientos: VscArrowSwap,
  bajas: VscArchive,
};

const MODELO_VACIO: ModeloReporte = {
  titulo: '',
  periodo: '',
  filtros: [],
  resumen: [],
  columnas: [{ titulo: '' }],
  filas: [],
  totales: null,
  archivo: 'activos',
};

export const ReportesActivosPage: React.FC = () => {
  const { datos, cargando, verActivos, verMovimientos } = useDatosActivos();
  const periodo = usePeriodo('30');
  const { desde, hasta } = periodo.rango;
  const disponibles = REPORTES.filter((r) => (r.clave === 'movimientos' ? verMovimientos : verActivos));
  const [clave, setClave] = useState<ClaveReporte>(disponibles[0]?.clave ?? 'resumen');
  const def = disponibles.find((r) => r.clave === clave) ?? disponibles[0] ?? REPORTES[0];
  const [fl, setFl] = useState<FiltrosReporte>(FILTROS_VACIOS);

  useEffect(() => {
    document.title = 'Reportes | Activos';
  }, []);

  const elegir = (k: ClaveReporte) => {
    setClave(k);
    setFl((a) => ({ ...FILTROS_VACIOS, q: a.q }));
  };
  const poner = (campo: keyof FiltrosReporte, valor: string) => setFl((a) => ({ ...a, [campo]: valor }));

  const modelo = useMemo(
    () => (datos ? armarReporte(def.clave, datos, fl, desde, hasta) : MODELO_VACIO),
    [def, datos, fl, desde, hasta],
  );

  const filtros = useMemo((): FiltroUI[] => {
    const todos = defFiltros(def.clave, datos);
    return def.filtros.map((k) => {
      const o = todos[k];
      return {
        clave: k,
        etiqueta: o.etiqueta,
        todos: o.todos,
        opciones: o.opciones,
        valor: String(fl[o.campo] ?? ''),
        onChange: (v) => poner(o.campo, v),
      };
    });
  }, [def, datos, fl]);

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscGraph}
        titulo="Reportes"
        regresarA="/admin/activos/inicio"
        meta={`${modelo.filas.length} fila${modelo.filas.length === 1 ? '' : 's'}`}
        acciones={<AccionesReporte modelo={modelo} />}
      />
      <PanelReportes
        tipos={disponibles.map((r) => ({ clave: r.clave, titulo: r.titulo, icono: ICONO[r.clave] }))}
        tipo={def.clave}
        onTipo={(k) => elegir(k as ClaveReporte)}
        periodo={def.usaPeriodo ? periodo : null}
        filtros={filtros}
        q={fl.q}
        onQ={(v) => poner('q', v)}
        onLimpiar={() => setFl(FILTROS_VACIOS)}
        modelo={modelo}
        cargando={cargando}
      />
    </div>
  );
};

export default ReportesActivosPage;
