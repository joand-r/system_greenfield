import { createContext, useContext } from 'react';
import type { Dock } from '../config/menu';

interface LayoutInfo {
  /** Dónde está el menú flotante */
  dock: Dock;
  /** La página ocupa toda la pantalla (sin márgenes) y el menú y el botón Regresar flotan encima */
  inmersivo: boolean;
}

export const LayoutContext = createContext<LayoutInfo>({ dock: 'left', inmersivo: false });
export const useLayout = () => useContext(LayoutContext);

/** Espacio (rem) que ocupa el menú flotante en su posición */
export const ESPACIO_MENU_REM = 17.5;
export const ALTO_MENU_ARRIBA_REM = 6;
