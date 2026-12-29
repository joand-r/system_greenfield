import React from 'react';
import { VscCloud } from 'react-icons/vsc';
import { useEnLinea } from '../../offline/conexion';
import { useColaSolicitudes } from '../../offline/cola';

export const BannerSinConexion: React.FC = () => {
  const enLinea = useEnLinea();
  const { pendientes } = useColaSolicitudes();
  const enEspera = pendientes.filter((p) => p.estado !== 'ERROR').length;
  if (enLinea) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2.5 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 font-fruitela text-xs font-semibold text-amber-800 dark:text-amber-300"
    >
      <VscCloud className="h-4 w-4 shrink-0" />
      <span>
        Sin conexión.{' '}
        {enEspera > 0
          ? `${enEspera} ${enEspera === 1 ? 'solicitud espera' : 'solicitudes esperan'} para enviarse solas.`
          : 'Tus solicitudes de mantenimiento se guardarán y se enviarán solas.'}
      </span>
    </div>
  );
};
