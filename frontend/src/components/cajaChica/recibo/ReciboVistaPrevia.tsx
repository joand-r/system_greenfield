import React, { useEffect, useRef } from 'react';
import { pintarRecibo, RECIBO_ALTO_MM, RECIBO_ANCHO_MM, type DatosRecibo } from './reciboCanvas';

interface Props {
  datos: DatosRecibo;
  className?: string;
}

/** Muestra el recibo tal como saldrá impreso; se redibuja a medida que cambian los datos (por ejemplo, al escribir el concepto) */
export const ReciboVistaPrevia: React.FC<Props> = ({ datos, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const { numero, fecha, monto, concepto, pago } = datos;
  const pagoClave = pago ? JSON.stringify(pago) : '';

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let vigente = true;
    const t = window.setTimeout(() => {
      if (vigente) pintarRecibo(canvas, { numero, fecha, monto, concepto, pago }, 1680);
    }, 60);
    return () => {
      vigente = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numero, fecha, monto, concepto, pagoClave]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Recibo${numero ? ` Nº ${numero}` : ''} por ${monto} bolivianos`}
      style={{ aspectRatio: `${RECIBO_ANCHO_MM} / ${RECIBO_ALTO_MM}` }}
      className={`block h-auto w-full rounded-xl border border-black/10 bg-white shadow-two dark:border-white/10 ${className}`}
    />
  );
};
