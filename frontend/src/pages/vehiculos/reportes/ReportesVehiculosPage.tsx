import React, { useEffect, useMemo, useState } from 'react';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { VscGraph } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { Boton } from '../../../components/ui/Boton';
import { ModalBase } from '../../../components/ui/ModalBase';
import { PieModal } from '../../../components/ui/PieModal';
import { CampoFormulario } from '../../../components/ui/CampoFormulario';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { BotonEditar } from '../../../components/ui/TablaDatos';
import { ModalReporteVehiculo } from '../../../components/vehiculos';
import type { ActividadResumen, VehiculoControl } from '../../../components/vehiculos';
import { ModalSeguimiento, claveFila } from '../../../components/vehiculos/reportes';
import type { FilaDetalleCamioneta, GuardarSeguimiento } from '../../../components/vehiculos/reportes';
import {
  armarCombustible,
  armarEventos,
  armarTaller,
  FILTROS_FLOTA_VACIOS,
  OPCIONES_ESTADO_EVENTO,
  OPCIONES_ESTADO_CARGA,
  OPCIONES_EVENTO,
  OPCIONES_FASE,
  VISTAS_FLOTA,
  type FiltrosFlota,
  type KmActual,
  type VistaFlota,
} from '../../../components/vehiculos/reportes/armar';
import { usePeriodo } from '../../../components/reportes/Periodo';
import { AccionesReporte, PanelReportes, type FiltroUI } from '../../../components/reportes/PanelReportes';
import { valores } from '../../../components/reportes/filtros';
import type { ModeloReporte } from '../../../components/reportes/modelo';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { reportesService } from '../../../services/vehiculos/reportes.service';
import { kilometrajeService, type CargaCombustible } from '../../../services/vehiculos/kilometraje.service';
import { useToast } from '../../../contexts/ToastContext';
import { useAuth } from '../../../contexts/AuthContext';
import { hoyISO } from '../../../utils/fecha';
import { comoErrorApp } from '../../../utils/errores';

const MODELO_VACIO: ModeloReporte = {
  titulo: '',
  periodo: '',
  filtros: [],
  resumen: [],
  columnas: [{ titulo: '' }],
  filas: [],
  totales: null,
  archivo: 'flota',
};

export const ReportesVehiculosPage: React.FC = () => {
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const periodo = usePeriodo('30');
  const { desde, hasta } = periodo.rango;
  const [fl, setFl] = useState<FiltrosFlota>(FILTROS_FLOTA_VACIOS);
  const [vehiculos, setVehiculos] = useState<VehiculoControl[]>([]);
  const [eventos, setEventos] = useState<ActividadResumen[] | null>(null);
  const [taller, setTaller] = useState<FilaDetalleCamioneta[] | null>(null);
  const [cargas, setCargas] = useState<CargaCombustible[] | null>(null);
  const [editando, setEditando] = useState<FilaDetalleCamioneta | null>(null);
  const [kmActual, setKmActual] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const [elegido, setElegido] = useState('');
  const [reporteDe, setReporteDe] = useState<string | null>(null);
  const vista = fl.vista;

  useEffect(() => {
    document.title = 'Reportes | Vehículos';
    vehiculoService
      .buscarVehiculos('')
      .then(setVehiculos)
      .catch(() => setVehiculos([]));
  }, []);

  useEffect(() => {
    let vigente = true;
    setEventos(null);
    vehiculoService
      .listarActividades({ desde, hasta, limite: 5000 })
      .then((r) => vigente && setEventos(r))
      .catch((e) => {
        if (!vigente) return;
        setEventos([]);
        toast.error('No se pudieron cargar los eventos', e?.response?.data?.message || e?.message);
      });
    return () => {
      vigente = false;
    };
  }, [desde, hasta]);

  useEffect(() => {
    if (vista !== 'taller' || taller) return;
    reportesService
      .detalleCamionetas()
      .then(setTaller)
      .catch((e) => {
        setTaller([]);
        toast.error('No se pudo cargar el reporte', e?.message);
      });
  }, [vista]);

  useEffect(() => {
    if (vista !== 'combustible') return;
    setCargas(null);
    kilometrajeService
      .cargas(desde, hasta)
      .then(setCargas)
      .catch((e) => {
        setCargas([]);
        toast.error('No se pudieron cargar las cargas de combustible', comoErrorApp(e)?.message);
      });
  }, [vista, desde, hasta]);

  const placas = useMemo(() => new Map(vehiculos.map((v) => [String(v.id), v.placa || v.nombre])), [vehiculos]);
  const kmPorVehiculo = useMemo<KmActual | undefined>(
    () =>
      kmActual
        ? new Map(vehiculos.map((v) => [String(v.id), v.kilometraje_actual > 0 ? v.kilometraje_actual : null]))
        : undefined,
    [kmActual, vehiculos],
  );
  const modelo = useMemo(() => {
    if (vista === 'taller') return taller ? armarTaller(taller, fl, hoyISO(), placas, kmPorVehiculo) : MODELO_VACIO;
    if (vista === 'combustible')
      return cargas ? armarCombustible(cargas, fl, desde, hasta, placas, kmPorVehiculo) : MODELO_VACIO;
    return eventos ? armarEventos(eventos, fl, desde, hasta, placas, kmPorVehiculo) : MODELO_VACIO;
  }, [vista, taller, cargas, eventos, fl, desde, hasta, placas, kmPorVehiculo]);
  const cargando = vista === 'taller' ? !taller : vista === 'combustible' ? !cargas : !eventos;

  const poner = (campo: keyof FiltrosFlota, valor: string) => setFl((a) => ({ ...a, [campo]: valor }));
  const cambiarVista = (v: string) =>
    setFl((a) => ({ ...FILTROS_FLOTA_VACIOS, q: a.q, activo: a.activo, vista: v as VistaFlota }));

  const filtroEstado = (clave: 'estado' | 'fase', opciones: { valor: string; texto: string }[]): FiltroUI => ({
    clave,
    etiqueta: 'Estado',
    todos: 'Todos los estados',
    opciones,
    valor: fl[clave],
    onChange: (v: string) => poner(clave, v),
  });
  const filtrosDeVista: FiltroUI[] =
    vista === 'eventos'
      ? [
          {
            clave: 'tipo',
            etiqueta: 'Evento',
            todos: 'Todos los eventos',
            opciones: OPCIONES_EVENTO,
            valor: fl.tipo,
            onChange: (v: string) => poner('tipo', v),
          },
          filtroEstado('estado', OPCIONES_ESTADO_EVENTO),
        ]
      : vista === 'combustible'
        ? [filtroEstado('estado', OPCIONES_ESTADO_CARGA)]
        : [filtroEstado('fase', OPCIONES_FASE)];
  const filtros: FiltroUI[] = [
    {
      clave: 'activo',
      etiqueta: 'Camionetas',
      todos: 'Todas',
      opciones: vehiculos.map((v) => ({ valor: String(v.id), texto: v.placa ? `${v.placa} · ${v.nombre}` : v.nombre })),
      valor: fl.activo,
      onChange: (v) => poner('activo', v),
    },
    ...filtrosDeVista,
  ];

  const guardar = async (d: GuardarSeguimiento) => {
    setGuardando(true);
    try {
      const nueva = await reportesService.guardarSeguimiento(d);
      setTaller((prev) => (prev || []).map((f) => (claveFila(f) === claveFila(nueva) ? nueva : f)));
      setEditando(null);
      toast.success('Guardado', 'Los datos de la camioneta se actualizaron');
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo guardar', e?.message || 'Intenta de nuevo');
    } finally {
      setGuardando(false);
    }
  };

  const unica = valores(fl.activo).length === 1 ? valores(fl.activo)[0] : '';
  const abrirReporteCamioneta = () => {
    if (unica) setReporteDe(unica);
    else {
      setElegido('');
      setEligiendo(true);
    }
  };
  const opcionesVehiculo = useMemo(
    () => vehiculos.map((v) => ({ id: String(v.id), label: v.placa || v.nombre, sublabel: v.nombre })),
    [vehiculos],
  );

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscGraph}
        titulo="Reportes"
        regresarA="/admin/panel/vehiculos"
        meta={`${modelo.filas.length} fila${modelo.filas.length === 1 ? '' : 's'}`}
        acciones={
          <AccionesReporte
            modelo={modelo}
            extra={
              <Boton icono={LiaTruckPickupSolid} onClick={abrirReporteCamioneta}>
                Reporte de camioneta
              </Boton>
            }
          />
        }
      />

      <PanelReportes
        tipos={[{ clave: 'flota', titulo: 'Flota', icono: VscGraph }]}
        tipo="flota"
        onTipo={() => undefined}
        vistas={VISTAS_FLOTA}
        vista={vista}
        onVista={cambiarVista}
        periodo={vista === 'taller' ? null : periodo}
        filtros={filtros}
        extras={[{ clave: 'km_actual', etiqueta: 'KM actual', activo: kmActual, onChange: setKmActual }]}
        extrasAyuda="KM actual: el último kilometraje registrado de la camioneta (combustible, revisión, mantenimiento, préstamo o entrega)."
        q={fl.q}
        onQ={(v) => poner('q', v)}
        onLimpiar={() => setFl((a) => ({ ...FILTROS_FLOTA_VACIOS, vista: a.vista }))}
        modelo={modelo}
        cargando={cargando}
        acciones={
          vista === 'taller' && tienePermiso('vehiculos_registrar')
            ? (f) => (
                <BotonEditar
                  titulo="Completar datos"
                  onClick={() => setEditando((taller || []).find((x) => claveFila(x) === f.id) ?? null)}
                />
              )
            : undefined
        }
      />

      <ModalBase
        isOpen={eligiendo}
        titulo="Reporte de camioneta"
        icono={LiaTruckPickupSolid}
        onClose={() => setEligiendo(false)}
        onSubmit={(e) => {
          e.preventDefault();
          if (!elegido) return;
          setEligiendo(false);
          setReporteDe(elegido);
        }}
        pie={<PieModal onCancelar={() => setEligiendo(false)} texto="Continuar" deshabilitado={!elegido} />}
      >
        <CampoFormulario etiqueta="Camioneta" requerido>
          <SearchableSelect
            placeholder="Elige una camioneta"
            value={elegido}
            options={opcionesVehiculo}
            onChange={setElegido}
          />
        </CampoFormulario>
      </ModalBase>

      {reporteDe && <ModalReporteVehiculo isOpen vehiculoId={reporteDe} onClose={() => setReporteDe(null)} />}
      <ModalSeguimiento fila={editando} guardando={guardando} onClose={() => setEditando(null)} onGuardar={guardar} />
    </div>
  );
};

export default ReportesVehiculosPage;
