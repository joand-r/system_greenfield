import React, { useState } from 'react';
import { VscCircleSlash } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { CampoFormulario } from '../ui/CampoFormulario';
import { Boton } from '../ui/Boton';
import { useToast } from '../../contexts/ToastContext';
import { comoErrorApp } from '../../utils/errores';

interface Props {
  titulo: string;
  accion: string;
  onClose: () => void;
  onConfirmar: (motivo: string) => Promise<void>;
}

export const ModalMotivo: React.FC<Props> = ({ titulo, accion, onClose, onConfirmar }) => {
  const toast = useToast();
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!motivo.trim()) return toast.warning('Falta el motivo', 'Escribe por qué se anula');
    setEnviando(true);
    try {
      await onConfirmar(motivo.trim());
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo anular', e?.message);
      setEnviando(false);
    }
  };

  return (
    <ModalBase
      isOpen
      titulo={titulo}
      icono={VscCircleSlash}
      onClose={onClose}
      onSubmit={enviar}
      pie={
        <>
          <Boton type="button" variante="secondary" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit" variante="danger" cargando={enviando}>
            {accion}
          </Boton>
        </>
      }
    >
      <CampoFormulario etiqueta="Motivo" requerido>
        <textarea
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={300}
          rows={3}
          className="campo"
          autoFocus
        />
      </CampoFormulario>
    </ModalBase>
  );
};
