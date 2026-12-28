import React, { useState } from 'react';
import { VscCheck } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { hoyISO, horaAhora } from '../../../utils/fecha';
import { getTipoActividad } from '../tipos';
import type { ActividadDetalle, CerrarActividad } from '../types';

import { Boton } from '../../ui/Boton';

interface Props {
  actividad: ActividadDetalle;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (d: CerrarActividad) => void;
}

export const ModalCerrarActividad: React.FC<Props> = ({ actividad, isOpen, onClose, onConfirm }) => {
  const [fecha, setFecha] = useState(hoyISO());
  const [hora, setHora] = useState(horaAhora());
  const [km, setKm] = useState(String(actividad.kilometraje));
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const esPrestamo = actividad.tipo === 'PRESTAMO';
  const verbo =
    actividad.tipo === 'MANTENIMIENTO'
      ? 'Registrar retorno del taller'
      : actividad.tipo === 'TRASPASO'
        ? 'Concretar traspaso'
        : 'Registrar devolución';

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fecha || !hora) return setError('Indica la fecha y la hora.');
    if (fecha < actividad.fecha_inicio) return setError('No puede ser anterior al inicio.');
    if (Number(km) < actividad.kilometraje)
      return setError(`El kilometraje no puede ser menor a ${actividad.kilometraje.toLocaleString('es-BO')} km.`);
    onConfirm({
      fecha_fin: fecha,
      hora_fin: hora,
      km_devolucion: esPrestamo || actividad.tipo === 'MANTENIMIENTO' ? Number(km) : undefined,
      observaciones: esPrestamo ? observaciones.trim() || undefined : undefined,
    });
  };

  return (
    <ModalBase
      isOpen={isOpen}
      titulo={verbo}
      subtitulo={`${getTipoActividad(actividad.tipo).label} · ${actividad.placa}`}
      onClose={onClose}
      onSubmit={enviar}
      pie={
        <>
          <Boton type="button" onClick={onClose} variante="secondary">
            Cancelar
          </Boton>
          <Boton type="submit">
            <VscCheck className="h-4 w-4" />
            Confirmar
          </Boton>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        <CampoFormulario etiqueta="Fecha de fin" requerido>
          <input
            type="date"
            className="campo"
            value={fecha}
            min={actividad.fecha_inicio}
            onChange={(e) => {
              setFecha(e.target.value);
              setError('');
            }}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Hora de fin" requerido>
          <input
            type="time"
            className="campo"
            value={hora}
            onChange={(e) => {
              setHora(e.target.value);
              setError('');
            }}
          />
        </CampoFormulario>
      </div>
      {actividad.tipo !== 'TRASPASO' && (
        <CampoFormulario
          etiqueta="Kilometraje al volver"
          requerido
          ayuda={`Salió con ${actividad.kilometraje.toLocaleString('es-BO')} km`}
        >
          <input
            type="number"
            min={actividad.kilometraje}
            className="campo"
            value={km}
            onChange={(e) => {
              setKm(e.target.value);
              setError('');
            }}
          />
        </CampoFormulario>
      )}
      {esPrestamo && (
        <CampoFormulario etiqueta="Observaciones">
          <textarea
            rows={3}
            maxLength={2000}
            className="campo resize-none"
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
          />
        </CampoFormulario>
      )}
      {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
    </ModalBase>
  );
};
