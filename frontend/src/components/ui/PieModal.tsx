import React from 'react';
import { Boton } from './Boton';

export const PieModal: React.FC<{
  onCancelar: () => void;
  texto?: string;
  textoCancelar?: string;
  deshabilitado?: boolean;
  cargando?: boolean;
  variante?: 'primary' | 'danger' | 'aviso';
}> = ({ onCancelar, texto = 'Guardar', textoCancelar = 'Cancelar', deshabilitado, cargando, variante = 'primary' }) => (
  <>
    <Boton type="button" onClick={onCancelar} variante="secondary" disabled={cargando}>
      {textoCancelar}
    </Boton>
    <Boton type="submit" variante={variante} disabled={deshabilitado} cargando={cargando}>
      {texto}
    </Boton>
  </>
);
