import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { SkeletonTarjetas } from '../../../components/ui/Skeleton/index';
import { AvisoAlertas, SITUACION_VEHICULO } from '../../../components/vehiculos/index';
import { AvisoNotificaciones } from '../../../components/notificaciones/index';
import { EN_TRAMITE, InsigniaEstadoSolicitud } from '../../../components/vehiculos/solicitudes/index';
import { solicitudService } from '../../../services/vehiculos/solicitudes.service';
import type { MiVehiculoDatos } from '../../../components/vehiculos/solicitudes/index';
import { BotonTarjeta } from '../../../components/ui/Controles';
import { PendientesDeEnvio } from '../../../components/offline/PendientesDeEnvio';
import { useColaSolicitudes } from '../../../offline/cola';
import { formatFecha } from '../../../utils/fecha';

export const MiVehiculoPage: React.FC = () => {
  const navigate = useNavigate();
  const [datos, setDatos] = useState<MiVehiculoDatos | null>(null);
  const [error, setError] = useState('');

  const { pendientes } = useColaSolicitudes();
  const cantidad = useRef(pendientes.length);

  const cargar = useCallback(
    () =>
      solicitudService
        .miVehiculo()
        .then(setDatos)
        .catch((e) => setError(e.message || 'No se pudieron cargar tus vehículos')),
    [],
  );

  useEffect(() => {
    document.title = 'Mi Vehículo';
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (cantidad.current === pendientes.length) return;
    cantidad.current = pendientes.length;
    cargar();
  }, [pendientes.length, cargar]);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo="Mi Vehículo"
        descripcion="Los vehículos que tienes asignados o en préstamo y lo que puedes solicitar"
        icono={LiaTruckPickupSolid}
        regresarA={false}
      />

      <AvisoNotificaciones />

      <PendientesDeEnvio />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          {error}
        </p>
      ) : !datos ? (
        <SkeletonTarjetas cantidad={1} conImagen={false} className="lg:grid-cols-3" />
      ) : datos.vehiculos.length === 0 ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          Aún no tienes vehículos asignados ni en préstamo.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {datos.vehiculos.map((v) => {
            const sit = SITUACION_VEHICULO[v.situacion];
            const activa =
              datos.solicitudes.find((s) => String(s.activo_id) === String(v.id) && EN_TRAMITE.includes(s.estado)) ??
              null;
            return (
              <BotonTarjeta
                variante="tarjeta"
                className="p-5"
                key={v.id}
                type="button"
                onClick={() => navigate(`/admin/panel/mi-vehiculo/${v.id}`)}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-black px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white dark:bg-white dark:text-black">
                    {v.placa}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${sit.clase}`}>{sit.label}</span>
                </div>
                <p className="mt-3 text-xs text-body-color dark:text-body-color-dark">
                  {v.acceso === 'PRESTAMO' ? (
                    <>
                      Te lo prestaron
                      {v.prestamo_desde && (
                        <b className="text-black dark:text-white">
                          {' '}
                          desde el {formatFecha(`${v.prestamo_desde}T12:00:00`)}
                        </b>
                      )}
                    </>
                  ) : (
                    <>
                      Asignado: <b className="text-black dark:text-white">{v.comercial_actual || 'Tú'}</b>
                    </>
                  )}
                </p>
                <p className="mt-1 font-titulo text-lg font-bold text-black dark:text-white">
                  {v.kilometraje_actual.toLocaleString('es-BO')} km
                </p>
                <AvisoAlertas alertas={v.alertas} compacto />
                {activa && (
                  <p className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-body-color dark:text-body-color-dark">
                    Solicitud en trámite <InsigniaEstadoSolicitud estado={activa.estado} />
                  </p>
                )}
              </BotonTarjeta>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MiVehiculoPage;
