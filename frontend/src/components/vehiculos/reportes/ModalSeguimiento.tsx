import React, { useEffect, useState } from 'react';
import { VscEdit } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import type { FilaDetalleCamioneta, GuardarSeguimiento } from './types';

import { Boton } from '../../ui/Boton';

interface Props {
  fila: FilaDetalleCamioneta | null;
  guardando: boolean;
  onClose: () => void;
  onGuardar: (d: GuardarSeguimiento) => void;
}

export const ModalSeguimiento: React.FC<Props> = ({ fila, guardando, onClose, onGuardar }) => {
  const [entrega, setEntrega] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [seQuedoEn, setSeQuedoEn] = useState('');

  useEffect(() => {
    if (!fila) return;
    setEntrega(fila.fecha_entrega || '');
    setObservaciones(fila.observaciones || '');
    setSeQuedoEn(fila.se_quedo_en || '');
  }, [fila]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fila) return;
    onGuardar({
      ...(fila.origen === 'MANTENIMIENTO'
        ? { actividad_id: fila.actividad_id! }
        : { solicitud_id: fila.solicitud_id! }),
      fecha_entrega_estimada: entrega || null,
      observaciones: observaciones.trim() || null,
      se_quedo_en: seQuedoEn.trim() || null,
    });
  };

  return (
    <ModalBase
      isOpen={!!fila}
      titulo={fila ? fila.placa : ''}
      subtitulo={fila?.comercial || undefined}
      icono={VscEdit}
      onClose={onClose}
      onSubmit={enviar}
      pie={
        <>
          <Boton type="button" onClick={onClose} variante="secondary">
            Cancelar
          </Boton>
          <Boton type="submit" cargando={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </Boton>
        </>
      }
    >
      <CampoFormulario etiqueta="Fecha estimada de entrega">
        <input
          type="date"
          className="campo"
          value={entrega}
          min={fila?.fecha_ingreso || undefined}
          onChange={(e) => setEntrega(e.target.value)}
        />
      </CampoFormulario>
      <CampoFormulario etiqueta="Se quedó en (con el jefe)">
        <textarea
          rows={3}
          maxLength={1000}
          className="campo resize-none"
          value={seQuedoEn}
          onChange={(e) => setSeQuedoEn(e.target.value)}
        />
      </CampoFormulario>
      <CampoFormulario etiqueta="Observaciones">
        <textarea
          rows={3}
          maxLength={1000}
          className="campo resize-none"
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
        />
      </CampoFormulario>
    </ModalBase>
  );
};
