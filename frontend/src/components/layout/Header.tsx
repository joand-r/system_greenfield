import { SLOT_REGRESAR } from '../ui/BotonRegresar';

/**
 * Barra superior: solo guarda el hueco del botón Regresar (ver BotonRegresar).
 * Ya no muestra el nombre del módulo: cada pantalla trae su propio título y el módulo se ve en el menú lateral.
 */
export const Header = () => (
  <header className="relative z-10 flex w-full items-center px-4 pt-4 font-fruitela sm:px-6 sm:pt-6">
    <div id={SLOT_REGRESAR} className="flex shrink-0 items-center" />
  </header>
);
