import React, { useEffect, useState } from 'react';
import { VscBell, VscBellSlash } from 'react-icons/vsc';
import { notificacionesService, type EstadoPush } from '../../services/notificaciones.service';

const TEXTO: Record<Exclude<EstadoPush, 'DESACTIVADO' | 'ACTIVADO'>, string> = {
  NO_SOPORTADO: 'Este navegador no permite recibir avisos. Prueba con Chrome.',
  IPHONE_SIN_INSTALAR: 'En iPhone los avisos solo funcionan con la app en tu pantalla de inicio: toca Compartir y luego "Agregar a inicio", y ábrela desde ahí.',
  BLOQUEADO: 'Bloqueaste los avisos. Para recibirlos, permite las notificaciones de este sitio en los ajustes del navegador.',
};

/** Tarjeta para activar los avisos al celular (aprobación de mantenimiento, rechazos, bajas) en este dispositivo */
export const AvisoNotificaciones: React.FC = () => {
  const [estado, setEstado] = useState<EstadoPush | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    notificacionesService.estado().then(setEstado).catch(() => setEstado('NO_SOPORTADO'));
  }, []);

  if (!estado) return null;

  const activar = async () => {
    setTrabajando(true);
    setError('');
    try {
      setEstado(await notificacionesService.activar());
    } catch (e: any) {
      setError(e.message || 'No se pudieron activar los avisos');
    } finally {
      setTrabajando(false);
    }
  };

  const desactivar = async () => {
    setTrabajando(true);
    await notificacionesService.desactivar();
    setEstado(await notificacionesService.estado());
    setTrabajando(false);
  };

  const activado = estado === 'ACTIVADO';
  const Icono = activado ? VscBell : VscBellSlash;

  return (
    <div className="tarjeta flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${activado ? 'bg-primary text-white' : 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}>
        <Icono className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-black dark:text-white">{activado ? 'Avisos activados en este dispositivo' : 'Recibe avisos en tu celular'}</p>
        <p className="text-xs text-body-color dark:text-body-color-dark">
          {activado
            ? 'Te avisaremos cuando tu mantenimiento sea aprobado y programado, si lo rechazan o si te dan de baja una camioneta.'
            : estado === 'DESACTIVADO'
              ? 'Entérate al instante cuando tu mantenimiento sea aprobado con fecha, sin entrar al sistema.'
              : TEXTO[estado]}
        </p>
        {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
      </div>
      {estado === 'DESACTIVADO' && (
        <button type="button" onClick={activar} disabled={trabajando} className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60">
          {trabajando ? 'Activando…' : 'Activar avisos'}
        </button>
      )}
      {activado && (
        <button type="button" onClick={desactivar} disabled={trabajando} className="rounded-xl border border-stroke px-4 py-2 text-xs font-bold text-body-color transition-colors hover:bg-gray-light disabled:opacity-60 dark:border-stroke-dark dark:text-body-color-dark dark:hover:bg-white/5">
          Desactivar
        </button>
      )}
    </div>
  );
};
