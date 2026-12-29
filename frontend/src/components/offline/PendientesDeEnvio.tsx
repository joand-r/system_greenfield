import React from 'react';
import { VscSync, VscTrash } from 'react-icons/vsc';
import { Boton } from '../ui/Boton';
import { Insignia, type TonoInsignia } from '../ui/Insignia';
import { useToast } from '../../contexts/ToastContext';
import { colaSolicitudes, useColaSolicitudes, type EstadoPendiente } from '../../offline/cola';
import { useEnLinea } from '../../offline/conexion';
import { formatFecha } from '../../utils/fecha';

const horaLocal = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false });

const ESTADO: Record<EstadoPendiente, { texto: string; tono: TonoInsignia }> = {
  PENDIENTE: { texto: 'Pendiente de envío', tono: 'aviso' },
  ENVIANDO: { texto: 'Enviando', tono: 'info' },
  ERROR: { texto: 'Requiere atención', tono: 'error' },
};

const servicioDe = (d: { es_rutinario?: boolean; es_reparacion?: boolean; es_menor?: boolean }) =>
  [d.es_rutinario && 'Mantenimiento rutinario', d.es_reparacion && 'Reparación'].filter(Boolean).join(' y ') ||
  (d.es_menor ? 'Servicio menor' : 'Solicitud de mantenimiento');

export const PendientesDeEnvio: React.FC<{ activoId?: string | number }> = ({ activoId }) => {
  const { pendientes } = useColaSolicitudes();
  const enLinea = useEnLinea();
  const toast = useToast();
  const lista = activoId === undefined ? pendientes : pendientes.filter((p) => String(p.activoId) === String(activoId));
  if (lista.length === 0) return null;
  return (
    <section className="tarjeta space-y-3 p-5 sm:p-6">
      <div>
        <h2 className="font-titulo text-lg font-bold text-black dark:text-white">Por enviar</h2>
        <p className="text-xs text-body-color dark:text-body-color-dark">
          Guardadas en tu celular. Se envían solas apenas haya señal.
        </p>
      </div>
      <ul className="divide-y divide-stroke dark:divide-stroke-dark">
        {lista.map((p) => (
          <li key={p.id} className="space-y-2 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-black dark:text-white">
                {p.placa} · {servicioDe(p.datos)}
              </span>
              <Insignia tono={ESTADO[p.estado].tono}>{ESTADO[p.estado].texto}</Insignia>
            </div>
            <p className="text-[11px] text-body-color dark:text-body-color-dark">
              Guardada el {formatFecha(p.creadaEn)}, {horaLocal(p.creadaEn)}
            </p>
            {p.estado === 'ERROR' && p.error && (
              <p className="rounded-xl border-l-4 border-red-500 bg-red-500/5 p-3 text-xs text-red-800 dark:text-red-300">
                {p.error}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {enLinea && (
                <Boton
                  type="button"
                  tamano="sm"
                  variante="secondary"
                  icono={VscSync}
                  onClick={() => {
                    (p.estado === 'ERROR' ? colaSolicitudes.reintentar(p) : colaSolicitudes.enviarAhora()).then(() =>
                      toast.info('Enviando…'),
                    );
                  }}
                >
                  {p.estado === 'ERROR' ? 'Reintentar' : 'Enviar ahora'}
                </Boton>
              )}
              <Boton
                type="button"
                tamano="sm"
                variante="danger"
                icono={VscTrash}
                onClick={() => colaSolicitudes.descartar(p.id)}
              >
                Descartar
              </Boton>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
