import React, { useState } from 'react';
import { VscFilePdf, VscNewFile } from 'react-icons/vsc';
import { BsPrinter } from 'react-icons/bs';
import { ModalBase } from '../../ui/ModalBase';
import { useToast } from '../../../contexts/ToastContext';
import { ReciboVistaPrevia } from './ReciboVistaPrevia';
import { descargarReciboPdf, FORMATO_IMPRESION_TEXTO, imprimirRecibo } from './reciboSalida';
import type { DatosRecibo } from './reciboCanvas';

interface Props {
  recibo: DatosRecibo | null;
  onClose: () => void;
}

/** Ver, imprimir o descargar en PDF un recibo generado (siempre en media carta) */
export const ReciboModal: React.FC<Props> = ({ recibo, onClose }) => {
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);

  const ejecutar = async (accion: (d: DatosRecibo) => Promise<void>) => {
    if (!recibo || ocupado) return;
    setOcupado(true);
    try {
      await accion(recibo);
    } catch (e: any) {
      toast.error('No se pudo preparar el recibo', e?.message || 'Intenta de nuevo');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <ModalBase
      isOpen={!!recibo}
      titulo={recibo?.numero ? `Recibo Nº ${recibo.numero}` : 'Recibo'}
      subtitulo={FORMATO_IMPRESION_TEXTO}
      icono={VscNewFile}
      ancho="xl"
      onClose={onClose}
      pie={
        <>
          <button type="button" onClick={onClose} className="btn btn-md btn-secondary">Cerrar</button>
          <button type="button" disabled={ocupado} onClick={() => ejecutar(descargarReciboPdf)} className="btn btn-md btn-secondary">
            <VscFilePdf className="h-4 w-4" /> Descargar PDF
          </button>
          <button type="button" disabled={ocupado} onClick={() => ejecutar(imprimirRecibo)} className="btn btn-md btn-primary">
            <BsPrinter className="h-4 w-4" /> Imprimir
          </button>
        </>
      }
    >
      {recibo && <ReciboVistaPrevia datos={recibo} />}
    </ModalBase>
  );
};
