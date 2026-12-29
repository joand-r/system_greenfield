import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { SkeletonFormulario } from '../../../components/ui/Skeleton';
import { EN_TRAMITE, FormularioSolicitud } from '../../../components/vehiculos/solicitudes';
import type { OpcionesSolicitud, PrepararSolicitud } from '../../../components/vehiculos/solicitudes';
import { solicitudService } from '../../../services/vehiculos/solicitudes.service';
import { useAuth } from '../../../contexts/AuthContext';
import { useLoading } from '../../../contexts/LoadingContext';
import { useToast } from '../../../contexts/ToastContext';
import { comoErrorApp } from '../../../utils/errores';
import { colaSolicitudes } from '../../../offline/cola';

export const SolicitudMantenimientoPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const { showLoading, hideLoading } = useLoading();
  const [base, setBase] = useState<PrepararSolicitud | null>(null);
  const [opciones, setOpciones] = useState<OpcionesSolicitud | null>(null);
  const [comercial, setComercial] = useState<string>();
  const [error, setError] = useState('');
  const volver = `/admin/panel/mi-vehiculo/${id}`;

  useEffect(() => {
    document.title = 'Solicitud de mantenimiento | Mi Vehículo';
    Promise.all([solicitudService.preparar(id!), solicitudService.opciones(), solicitudService.miVehiculo()])
      .then(([b, o, mi]) => {
        if (mi.solicitudes.some((s) => String(s.activo_id) === String(id) && EN_TRAMITE.includes(s.estado))) {
          toast.warning('Este vehículo ya tiene una solicitud en trámite');
          navigate(volver, { replace: true });
          return;
        }
        colaSolicitudes.listar().then((cola) => {
          if (cola.some((p) => String(p.activoId) === String(id) && p.estado !== 'ERROR')) {
            toast.warning('Este vehículo ya tiene una solicitud guardada por enviar');
            navigate(volver, { replace: true });
          }
        });
        setBase(b);
        setOpciones(o);
        setComercial(b.vehiculo.comercial_actual || user?.nombre);
      })
      .catch((e) => setError(e.message || 'No se pudo preparar la solicitud'));
  }, [id]);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 font-fruitela">
      <BotonRegresar a={volver} destino="Mi Vehículo" />
      <div>
        <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Solicitud de mantenimiento</h1>
        <p className="text-xs text-body-color dark:text-body-color-dark">Mantenimiento y reparación de vehículo</p>
      </div>

      <div className="tarjeta p-5 sm:p-6">
        {error ? (
          <p className="text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
        ) : !base || !opciones ? (
          <SkeletonFormulario campos={6} />
        ) : (
          <FormularioSolicitud
            vehiculo={base.vehiculo}
            comercial={comercial}
            ultima={base.ultima}
            opciones={opciones}
            onCancelar={() => navigate(volver)}
            onEnviar={async (d) => {
              showLoading('Enviando solicitud');
              try {
                const r = await solicitudService.crearConRespaldo(id!, base.vehiculo.placa, d);
                if (r.pendiente) {
                  toast.info(
                    'Guardada sin conexión',
                    'Se enviará sola apenas tu celular tenga señal. Puedes cerrar la app.',
                  );
                } else {
                  toast.success(
                    d.es_menor ? 'Servicio menor enviado' : 'Solicitud enviada',
                    d.es_menor
                      ? 'No necesita aprobación: ya puedes llevar el vehículo al taller.'
                      : 'El operador la revisará y te avisará aquí.',
                  );
                }
                navigate(volver, { replace: true });
              } catch (causa) {
                const e = comoErrorApp(causa);
                toast.error('No se pudo enviar', e.message || 'Revisa los datos e intenta de nuevo');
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

export default SolicitudMantenimientoPage;
