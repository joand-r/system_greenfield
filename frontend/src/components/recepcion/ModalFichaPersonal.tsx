import React from 'react';
import { ModalPersonal } from '../personal/ModalPersonal';
import { tiposVisibles } from '../../utils/tipoPersonal';
import type { Persona } from '../../services/recepcion/personal.service';

interface Props {
  persona: Persona;
  onClose: () => void;
  onCambio: () => void;
}

export const ModalFichaPersonal: React.FC<Props> = ({ persona, onClose, onCambio }) => (
  <ModalPersonal
    persona={persona}
    modo="recepcion"
    tiposDisponibles={tiposVisibles(persona.tipo === 'FAMILIA')}
    onClose={onClose}
    onCambio={onCambio}
  />
);
