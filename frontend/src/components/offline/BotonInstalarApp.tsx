import React, { useState } from 'react';
import { VscCloudDownload } from 'react-icons/vsc';
import { Boton } from '../ui/Boton';
import InfoModal from '../ui/InfoModal';
import { esIos, useInstalarApp } from '../../offline/instalacion';

export const BotonInstalarApp: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { visible, instalar, hayPrompt } = useInstalarApp();
  const [pasos, setPasos] = useState(false);
  if (!visible) return null;

  const alPulsar = () => {
    if (hayPrompt) void instalar();
    else setPasos(true);
  };

  return (
    <>
      <Boton type="button" variante="soft" icono={VscCloudDownload} onClick={alPulsar} className={className}>
        Instalar la app en mi celular
      </Boton>
      <InfoModal
        isOpen={pasos}
        title="Instalar la app"
        message={
          esIos()
            ? 'En Safari toca el botón Compartir y elige «Agregar a pantalla de inicio». Quedará como un ícono más de tu celular.'
            : 'Abre el menú ⋮ del navegador y elige «Instalar aplicación» o «Agregar a pantalla de inicio». Quedará como un ícono más de tu celular.'
        }
        onClose={() => setPasos(false)}
      />
    </>
  );
};
