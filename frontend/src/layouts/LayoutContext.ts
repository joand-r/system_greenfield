import { createContext, useContext } from 'react';
import type { Dock } from '../config/menu';

interface LayoutInfo {
  /** Dónde está el menú: a la izquierda en pantalla grande y arriba en celular */
  dock: Dock;
  /** La página ocupa toda la pantalla (sin márgenes) y el menú y el botón Regresar flotan encima */
  inmersivo: boolean;
  /** Espacio (rem) que el menú vertical ocupa desde el borde de la pantalla (cambia al contraerlo). 0 si va arriba. */
  espacioRem: number;
  /** Alto (rem) que ocupan los menús arriba (principal + secundario). 0 si el menú va a un costado. */
  altoRem: number;
}

export const LayoutContext = createContext<LayoutInfo>({ dock: 'left', inmersivo: false, espacioRem: 0, altoRem: 0 });
export const useLayout = () => useContext(LayoutContext);
