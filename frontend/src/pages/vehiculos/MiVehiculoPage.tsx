import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { SkeletonTarjetas } from '../../components/ui/Skeleton';
import { AvisoAlertas, SITUACION_VEHICULO } from '../../components/vehiculos';
import { AvisoNotificaciones } from '../../components/notificaciones';
import { EN_TRAMITE, InsigniaEstadoSolicitud } from '../../components/vehiculos/solicitudes';
import { solicitudService } from '../../services/vehiculos/solicitudes.service';
import type { MiVehiculoDatos } from '../../components/vehiculos/solicitudes';

/** Mi Vehículo: la persona ve los vehículos que tiene asignados (uno o varios) y entra a las opciones de cada uno */
export const MiVehiculoPage: React.FC = () => {
  const navigate = useNavigate();
  const [datos, setDatos] = useState<MiVehiculoDatos | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Mi Vehículo';
    solicitudService.miVehiculo().then(setDatos).catch((e) => setError(e.message || 'No se pudieron cargar tus vehículos'));
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 font-fruitela">
      <EncabezadoPagina titulo="Mi Vehículo" descripcion="Los vehículos que tienes asignados y lo que puedes solicitar" icono={LiaTruckPickupSolid} regresarA={false} />

      <AvisoNotificaciones />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
      ) : !datos ? (
        <SkeletonTarjetas cantidad={1} conImagen={false} className="lg:grid-cols-3" />
      ) : datos.vehiculos.length === 0 ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">Aún no tienes vehículos asignados.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {datos.vehiculos.map((v) => {
            const sit = SITUACION_VEHICULO[v.situacion];
            const activa = datos.solicitudes.find((s) => String(s.activo_id) === String(v.id) && EN_TRAMITE.includes(s.estado)) ?? null;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => navigate(`/admin/panel/mi-vehiculo/${v.id}`)}
                className="rounded-2xl border border-stroke bg-white p-5 text-left transition-all hover:border-primary/40 hover:shadow-two focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-stroke-dark dark:bg-dark dark:hover:border-white/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-black px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white dark:bg-white dark:text-black">{v.placa}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${sit.clase}`}>{sit.label}</span>
                </div>
                <p className="mt-3 text-base font-bold text-black dark:text-white">{v.nombre}</p>
                <p className="text-xs text-body-color dark:text-body-color-dark">{[v.color, v.anho, v.lugar].filter(Boolean).join(' · ')}</p>
                <p className="mt-2 text-[11px] font-semibold text-body-color dark:text-body-color-dark">{v.kilometraje_actual.toLocaleString('es-BO')} km</p>
                <AvisoAlertas alertas={v.alertas} compacto />
                {activa && (
                  <p className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-body-color dark:text-body-color-dark">
                    Solicitud en trámite <InsigniaEstadoSolicitud estado={activa.estado} />
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MiVehiculoPage;
