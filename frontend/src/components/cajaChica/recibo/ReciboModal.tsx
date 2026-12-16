import React, { useState } from 'react';
import { VscFilePdf, VscNewFile } from 'react-icons/vsc';
import { BsPrinter } from 'react-icons/bs';
import { ModalBase } from '../../ui/ModalBase';
import { useToast } from '../../../contexts/ToastContext';
import { ReciboVistaPrevia } from './ReciboVistaPrevia';
import { descargarReciboPdf, FORMATO_IMPRESION_TEXTO, imprimirRecibo } from './reciboSalida';
import type { DatosRecibo } from './reciboCanvas';
import { Boton } from '../../ui/Boton';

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
          <Boton type="button" onClick={onClose} variante="secondary">Cerrar</Boton>
          <Boton type="button" cargando={ocupado} onClick={() => ejecutar(descargarReciboPdf)} variante="secondary">
            <VscFilePdf className="h-4 w-4" /> Descargar PDF
          </Boton>
          <Boton type="button" cargando={ocupado} onClick={() => ejecutar(imprimirRecibo)}>
            <BsPrinter className="h-4 w-4" /> Imprimir
          </Boton>
        </>
      }
    >
      {recibo && <ReciboVistaPrevia datos={recibo} />}
    </ModalBase>
  );
};
