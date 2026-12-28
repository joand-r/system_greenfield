import { SLOT_REGRESAR } from '../ui/BotonRegresar';

export const Header = () => (
  <header className="relative z-10 flex w-full items-center px-4 pt-4 font-fruitela sm:px-6 sm:pt-6">
    <div id={SLOT_REGRESAR} className="flex shrink-0 items-center" />
  </header>
);
