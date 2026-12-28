import React, { useState } from 'react';
import { VscCheck, VscCloudDownload, VscWarning } from 'react-icons/vsc';
import { FotosActividad } from '../registro';
import type { FotoItem } from '../registro';
import { CARPETAS_IMAGEN } from '../../../config';
import { MiniaturaArchivo } from '../MiniaturaArchivo';
import type { ActividadDetalle } from '../types';

import { Boton } from '../../ui/Boton';

interface Props {
  actividad: ActividadDetalle;
  onDescargar: () => void;
  onGuardar: (url: string) => void;
  soloLectura?: boolean;
}

export const PanelActaFirmada: React.FC<Props> = ({ actividad, onDescargar, onGuardar, soloLectura }) => {
  const [archivo, setArchivo] = useState<FotoItem[]>([]);
  const [cambiando, setCambiando] = useState(false);
  const [error, setError] = useState('');
  const firmada = actividad.acta_firmada_url;
  const anulada = actividad.estado === 'ANULADA' || !!soloLectura;

  const guardar = () => {
    if (!archivo[0]) return setError('Sube la foto o el PDF del acta firmada.');
    onGuardar(archivo[0].url);
    setArchivo([]);
    setCambiando(false);
    setError('');
  };

  return (
    <section className="tarjeta p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-titulo text-lg font-bold text-black dark:text-white">Acta de entrega firmada</h2>
          <p className="text-xs text-body-color dark:text-body-color-dark">
            Imprime el acta, haz que la firme quien recibe la camioneta y sube la foto o el PDF.
          </p>
        </div>
        <span
          className={`rounded-md px-2.5 py-1 text-xs font-bold ${firmada ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'}`}
        >
          {firmada ? 'Firmada' : 'Pendiente de firma'}
        </span>
      </div>

      <div className="space-y-4">
        {firmada && !cambiando ? (
          <div className="flex flex-wrap items-center gap-4">
            <MiniaturaArchivo
              url={firmada}
              alt="Acta de entrega firmada"
              className="block w-fit overflow-hidden rounded-xl"
              claseImagen="max-h-48 rounded-xl border border-stroke dark:border-stroke-dark"
            />
            {!anulada && (
              <Boton type="button" onClick={() => setCambiando(true)} variante="secondary">
                Reemplazar
              </Boton>
            )}
          </div>
        ) : (
          !anulada && (
            <>
              <FotosActividad
                fotos={archivo}
                onChange={(f) => {
                  setArchivo(f.slice(-1));
                  setError('');
                }}
                max={1}
                etiqueta="Acta firmada (foto o PDF)"
                carpeta={CARPETAS_IMAGEN.ACTIVIDAD_VEHICULAR}
              />
              {error && (
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                  <VscWarning className="h-3.5 w-3.5" />
                  {error}
                </p>
              )}
            </>
          )
        )}

        {!anulada && (!firmada || cambiando) && (
          <div className="flex flex-wrap justify-end gap-2">
            <Boton type="button" onClick={onDescargar} variante="secondary">
              <VscCloudDownload className="h-4 w-4" />
              Descargar acta para imprimir
            </Boton>
            {cambiando && (
              <Boton
                type="button"
                onClick={() => {
                  setCambiando(false);
                  setArchivo([]);
                  setError('');
                }}
                variante="secondary"
              >
                Cancelar
              </Boton>
            )}
            <Boton type="button" onClick={guardar}>
              <VscCheck className="h-4 w-4" />
              Guardar acta firmada
            </Boton>
          </div>
        )}
      </div>
    </section>
  );
};
