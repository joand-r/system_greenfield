import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { VscArrowLeft } from 'react-icons/vsc';
import { Boton } from './Boton';

/** Id del hueco de la barra superior (Header) donde se muestra el botón */
export const SLOT_REGRESAR = 'slot-regresar';

interface Props {
  /** Ruta a la que vuelve (enlace). Si no se da, usa onClick. */
  a?: string;
  onClick?: () => void;
  /** Solo para lectores de pantalla: "Regresar a Vehículos" */
  destino?: string;
  className?: string;
}

const CLASES =
  'inline-flex w-fit items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-primary/90 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:bg-white dark:text-primary dark:hover:bg-white/90';

/**
 * ÚNICO botón para volver atrás en todo el sistema. Siempre dice "Regresar".
 * Se muestra en la barra superior, junto al título de la página (si no hay barra, queda en su lugar).
 */
export const BotonRegresar: React.FC<Props> = ({ a, onClick, destino, className = '' }) => {
  const [slot, setSlot] = useState<HTMLElement | null>(() => document.getElementById(SLOT_REGRESAR));
  useEffect(() => setSlot(document.getElementById(SLOT_REGRESAR)), []);

  const contenido = (
    <>
      <VscArrowLeft className="h-4 w-4" />
      Regresar
    </>
  );
  const etiqueta = destino ? `Regresar a ${destino}` : 'Regresar';
  const boton = a ? (
    <Link to={a} aria-label={etiqueta} className={`${CLASES} ${className}`}>
      {contenido}
    </Link>
  ) : (
    <Boton variante="primary" className={`w-fit rounded-full px-4 py-2 ${className}`} type="button" onClick={onClick} aria-label={etiqueta}>
      {contenido}
    </Boton>
  );
  return slot ? createPortal(boton, slot) : boton;
};
