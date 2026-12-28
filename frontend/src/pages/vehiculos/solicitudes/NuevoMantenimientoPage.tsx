import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { VscArrowRight, VscWarning } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { StepperProgress } from '../../../components/ui/Stepper';
import { CampoFormulario } from '../../../components/ui/CampoFormulario';
import { SkeletonFormulario } from '../../../components/ui/Skeleton';
import { SelectorVehiculo } from '../../../components/vehiculos/registro';
import { FormularioSolicitud, EN_TRAMITE } from '../../../components/vehiculos/solicitudes';
import type {
  OpcionesSolicitud,
  PrepararSolicitud,
  SolicitudMantenimiento,
} from '../../../components/vehiculos/solicitudes';
import type { VehiculoControl } from '../../../components/vehiculos';
import { solicitudService } from '../../../services/vehiculos/solicitudes.service';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { useAuth } from '../../../contexts/AuthContext';
import { useLoading } from '../../../contexts/LoadingContext';
import { useToast } from '../../../contexts/ToastContext';
import { comoErrorApp } from '../../../utils/errores';

const PASOS = [
  { id: 1, title: 'Datos' },
  { id: 2, title: 'Imprimir y firmar' },
  { id: 3, title: 'Validar y agendar' },
  { id: 4, title: 'Taller' },
  { id: 5, title: 'Factura' },
];

export const NuevoMantenimientoPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const { showLoading, hideLoading } = useLoading();

  const [vehiculo, setVehiculo] = useState<VehiculoControl | null>(null);
  const [base, setBase] = useState<PrepararSolicitud | null>(null);
  const [opciones, setOpciones] = useState<OpcionesSolicitud | null>(null);
  const [abierta, setAbierta] = useState<SolicitudMantenimiento | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const volver = params.get('vehiculo')
    ? `/admin/panel/vehiculos/control/${params.get('vehiculo')}`
    : '/admin/panel/vehiculos/control';

  useEffect(() => {
    document.title = 'Registrar mantenimiento | Control Vehicular';
    const id = params.get('vehiculo');
    if (id)
      vehiculoService
        .obtenerVehiculo(id)
        .then(setVehiculo)
        .catch(() => undefined);
  }, []);

  useEffect(() => {
    setBase(null);
    setAbierta(null);
    setError('');
    if (!vehiculo) return;
    let vivo = true;
    setCargando(true);
    Promise.all([
      solicitudService.prepararEncargado(vehiculo.id),
      vehiculoService.opciones(),
      solicitudService.listar({ activo_id: vehiculo.id }),
    ])
      .then(([b, o, sol]) => {
        if (!vivo) return;
        setBase(b);
        setOpciones({ talleres: o.talleres, tipos_mantenimiento: o.tipos_mantenimiento });
        setAbierta(sol.find((s) => EN_TRAMITE.includes(s.estado)) ?? null);
      })
      .catch((e) => vivo && setError(e.message || 'No se pudo preparar la solicitud'))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [vehiculo?.id]);

  const enTaller = base?.vehiculo.situacion === 'EN_TALLER';

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar a={volver} destino="Control Vehicular" />

      <div>
        <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Registrar mantenimiento</h1>
        <p className="text-xs text-body-color dark:text-body-color-dark">
          Solicitud de Mantenimiento y Reparación de vehículo: la misma hoja que llena un comercial.
        </p>
      </div>

      <div className="tarjeta px-5 py-3">
        <StepperProgress steps={PASOS} activeStep={0} className="!gap-0" />
      </div>

      <div className="tarjeta space-y-6 p-5 sm:p-6">
        <CampoFormulario etiqueta="Vehículo (placa)" requerido>
          <SelectorVehiculo value={vehiculo} onChange={setVehiculo} />
        </CampoFormulario>

        {error ? (
          <p className="text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
        ) : !vehiculo ? (
          <p className="text-xs text-body-color dark:text-body-color-dark">
            Elige el vehículo para armar la hoja con sus datos.
          </p>
        ) : cargando || !base || !opciones ? (
          <SkeletonFormulario campos={5} />
        ) : abierta ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
          >
            <span className="flex items-start gap-2">
              <VscWarning className="mt-0.5 h-4 w-4 shrink-0" />
              Este vehículo ya tiene la solicitud {abierta.codigo} en trámite. Termínala antes de registrar otra.
            </span>
            <Link to={`/admin/panel/vehiculos/control/solicitud/${abierta.id}`} className="btn btn-md btn-primary">
              Ver solicitud
              <VscArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : enTaller ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
          >
            <VscWarning className="mt-0.5 h-4 w-4 shrink-0" />
            Este vehículo ya está en el taller. Registra primero su retorno.
          </div>
        ) : (
          <FormularioSolicitud
            key={String(vehiculo.id)}
            vehiculo={base.vehiculo}
            comercial={base.vehiculo.comercial_actual || user?.nombre}
            ultima={base.ultima}
            opciones={opciones}
            textoEnviar="Registrar y generar hoja"
            notaAgenda="Al registrar se genera la hoja en PDF para imprimir y firmar. La fecha y hora del servicio se definen al validar y agendar con el taller. El servicio menor no lleva hoja ni agenda."
            onCancelar={() => navigate(volver)}
            onEnviar={async (d) => {
              showLoading('Registrando mantenimiento');
              try {
                const creada = await solicitudService.crearComoEncargado(vehiculo.id, d);
                toast.success(
                  d.es_menor ? 'Servicio menor registrado' : 'Mantenimiento registrado',
                  d.es_menor
                    ? 'No necesita hoja ni firma: registra el ingreso al taller cuando llegue.'
                    : 'Imprime la hoja y consigue la firma.',
                );
                navigate(`/admin/panel/vehiculos/control/solicitud/${creada.id}`, {
                  replace: true,
                  state: { vistaPrevia: !d.es_menor },
                });
              } catch (causa) {
                const e = comoErrorApp(causa);
                toast.error('No se pudo registrar', e.message || 'Revisa los datos e intenta de nuevo');
              } finally {
                hideLoading();
              }
            }}
          />
        )}
      </div>
    </div>
  );
};

export default NuevoMantenimientoPage;
