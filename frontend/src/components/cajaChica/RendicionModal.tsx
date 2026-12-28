import React, { useState } from 'react';
import { VscFilePdf } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { useToast } from '../../contexts/ToastContext';
import { cajaChicaService } from '../../services/cajaChica/cajaChica.service';
import { periodoActual } from './format';
import { generarRendicionPdf } from './rendicionPdf';
import type { Caja } from './types';

import { Boton } from '../ui/Boton';
import { comoErrorApp } from '../../utils/errores';

interface Props {
  caja: Caja | null;
  onClose: () => void;
}

export const RendicionModal: React.FC<Props> = ({ caja, onClose }) => {
  const toast = useToast();
  const [mes, setMes] = useState(periodoActual());
  const [generando, setGenerando] = useState(false);
  const hoy = periodoActual();

  const descargar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!caja || generando) return;
    setGenerando(true);
    try {
      await generarRendicionPdf(await cajaChicaService.rendicion(caja.id, { mes }));
      onClose();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo generar el PDF', e?.message);
    } finally {
      setGenerando(false);
    }
  };

  return (
    <ModalBase
      isOpen={!!caja}
      titulo="Rendición mensual"
      subtitulo={caja ? `${caja.nombre} · ${caja.lugar}` : undefined}
      icono={VscFilePdf}
      onClose={onClose}
      onSubmit={descargar}
      pie={
        <>
          <Boton type="button" onClick={onClose} variante="secondary">
            Cancelar
          </Boton>
          <Boton type="submit" cargando={generando}>
            <VscFilePdf className="h-4 w-4" /> {generando ? 'Generando…' : 'Descargar PDF'}
          </Boton>
        </>
      }
    >
      <label className="block text-xs font-bold text-black dark:text-white">
        ¿De qué mes quieres la rendición?
        <input
          type="month"
          value={mes}
          max={hoy}
          onChange={(e) => setMes(e.target.value || hoy)}
          className="campo mt-1.5"
          autoFocus
        />
      </label>
    </ModalBase>
  );
};
