import { createContext, useContext } from 'react';
import type { Dock } from '../config/menu';

interface LayoutInfo {
  dock: Dock;
  inmersivo: boolean;
  espacioRem: number;
  altoRem: number;
}

export const LayoutContext = createContext<LayoutInfo>({ dock: 'left', inmersivo: false, espacioRem: 0, altoRem: 0 });
export const useLayout = () => useContext(LayoutContext);
