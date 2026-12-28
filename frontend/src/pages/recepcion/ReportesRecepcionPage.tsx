import React, { useEffect, useMemo, useState } from 'react';
import {
  VscArrowDown,
  VscArrowSwap,
  VscArrowUp,
  VscBook,
  VscGraph,
  VscMail,
  VscOrganization,
  VscPackage,
} from 'react-icons/vsc';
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
} from '../../components/recepcion/reportes/armar';
import type { ModeloReporte } from '../../components/reportes/modelo';
import { reporteRecepcionService, type DatosReporte } from '../../services/recepcion/reporte.service';
import { useToast } from '../../contexts/ToastContext';
import { type ErrorApp } from '../../utils/errores';

const ICONO: Record<ClaveReporte, IconType> = {
  resumen: VscGraph,
  documentos: VscMail,
  movimientos: VscArrowSwap,
  entradas: VscArrowDown,
  salidas: VscArrowUp,
  stock: VscPackage,
  personal: VscOrganization,
  contactos: VscBook,
};

const MODELO_VACIO: ModeloReporte = {
  titulo: '',
  periodo: '',
  filtros: [],
  resumen: [],
  columnas: [{ titulo: '' }],
  filas: [],
  totales: null,
  archivo: 'recepcion',
};

export const ReportesRecepcionPage: React.FC = () => {
  const toast = useToast();
  const periodo = usePeriodo('30');
  const { desde, hasta } = periodo.rango;
  const [clave, setClave] = useState<ClaveReporte>('resumen');
  const def = REPORTES.find((r) => r.clave === clave)!;
  const [fl, setFl] = useState<FiltrosReporte>(FILTROS_VACIOS);
  const [datos, setDatos] = useState<DatosReporte | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Reportes | Recepción';
  }, []);
  useEffect(() => {
    let vigente = true;
    setCargando(true);
    reporteRecepcionService
      .datos(desde, hasta)
      .then((d) => vigente && setDatos(d))
      .catch((e: ErrorApp) => vigente && toast.error('No se pudieron cargar los datos', e?.message))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [desde, hasta]);

  const elegir = (k: ClaveReporte) => {
    setClave(k);
    const d = REPORTES.find((r) => r.clave === k)!;
    setFl((a) => ({ ...FILTROS_VACIOS, q: a.q, vista: d.vistas?.[0].valor ?? '' }));
  };
  const poner = (campo: keyof FiltrosReporte, valor: string) => setFl((a) => ({ ...a, [campo]: valor }));

  const modelo = useMemo(
    () =>
      datos ? armarReporte(clave, datos, { ...fl, vista: fl.vista || def.vistas?.[0].valor || '' }) : MODELO_VACIO,
    [clave, datos, fl, def],
  );

  const filtros = useMemo((): FiltroUI[] => {
    const todos = defFiltros(clave, datos);
    return def.filtros.map((k) => {
      const o = todos[k];
      return {
        clave: k,
        etiqueta: o.etiqueta,
        todos: o.todos,
        opciones: o.opciones,
        valor: String(fl[o.campo] ?? ''),
        onChange: (v) => poner(o.campo, v),
        unica: o.unica,
      };
    });
  }, [clave, datos, def, fl]);

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscGraph}
        titulo="Reportes"
        regresarA="/admin/recepcion"
        meta={`${modelo.filas.length} fila${modelo.filas.length === 1 ? '' : 's'}`}
        acciones={<AccionesReporte modelo={modelo} />}
      />
      <PanelReportes
        tipos={REPORTES.map((r) => ({ clave: r.clave, titulo: r.titulo, icono: ICONO[r.clave] }))}
        tipo={clave}
        onTipo={(k) => elegir(k as ClaveReporte)}
        vistas={def.vistas}
        vista={fl.vista || def.vistas?.[0].valor}
        onVista={(v) => poner('vista', v)}
        periodo={def.usaPeriodo ? periodo : null}
        filtros={filtros}
        q={fl.q}
        onQ={(v) => poner('q', v)}
        onLimpiar={() => setFl((a) => ({ ...FILTROS_VACIOS, vista: a.vista }))}
        modelo={modelo}
        cargando={cargando}
        aviso={
          datos?.recortado && def.usaPeriodo ? (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs font-semibold text-amber-800 dark:text-amber-300">
              Hay más de 5.000 registros en este período y se muestran solo los más recientes. Acorta las fechas para
              verlos todos.
            </p>
          ) : null
        }
      />
    </div>
  );
};

export default ReportesRecepcionPage;
