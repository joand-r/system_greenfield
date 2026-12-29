import React, { useEffect, useMemo, useState } from 'react';
import { VscAccount, VscDeviceMobile, VscGraph, VscMail } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { AccionesReporte, PanelReportes, type FiltroUI } from '../../components/reportes/PanelReportes';
import {
  armarReporte,
  defFiltros,
  FILTROS_VACIOS,
  REPORTES,
  type ClaveReporte,
  type FiltrosReporte,
} from '../../components/telefonia/reportes/armar';
import { useDatosLineas } from '../../components/telefonia/reportes/datos';
import type { ModeloReporte } from '../../components/reportes/modelo';

const ICONO: Record<ClaveReporte, IconType> = {
  resumen: VscGraph,
  lineas: VscDeviceMobile,
  responsables: VscAccount,
  celulares: VscMail,
};

const MODELO_VACIO: ModeloReporte = {
  titulo: '',
  periodo: '',
  filtros: [],
  resumen: [],
  columnas: [{ titulo: '' }],
  filas: [],
  totales: null,
  archivo: 'lineas',
};

export const ReportesLineasPage: React.FC = () => {
  const { datos, cargando, verLineas, verCelulares } = useDatosLineas();
  const disponibles = REPORTES.filter((r) => (r.clave === 'celulares' ? verCelulares : verLineas));
  const [clave, setClave] = useState<ClaveReporte>(disponibles[0]?.clave ?? 'resumen');
  const def = disponibles.find((r) => r.clave === clave) ?? disponibles[0] ?? REPORTES[0];
  const [fl, setFl] = useState<FiltrosReporte>(FILTROS_VACIOS);

  useEffect(() => {
    document.title = 'Reportes | Líneas';
  }, []);

  const elegir = (k: ClaveReporte) => {
    setClave(k);
    setFl((a) => ({ ...FILTROS_VACIOS, q: a.q }));
  };
  const poner = (campo: keyof FiltrosReporte, valor: string) => setFl((a) => ({ ...a, [campo]: valor }));

  const modelo = useMemo(() => (datos ? armarReporte(def.clave, datos, fl) : MODELO_VACIO), [def, datos, fl]);

  const filtros = useMemo((): FiltroUI[] => {
    const todos = defFiltros(datos);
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
        regresarA="/admin/lineas/inicio"
        meta={`${modelo.filas.length} fila${modelo.filas.length === 1 ? '' : 's'}`}
        acciones={<AccionesReporte modelo={modelo} />}
      />
      <PanelReportes
        tipos={disponibles.map((r) => ({ clave: r.clave, titulo: r.titulo, icono: ICONO[r.clave] }))}
        tipo={def.clave}
        onTipo={(k) => elegir(k as ClaveReporte)}
        periodo={null}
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

export default ReportesLineasPage;
