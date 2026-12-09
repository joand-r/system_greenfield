import { createContext, useContext } from 'react';

/**
 * Verdadero cuando una página se muestra dentro de otra (p. ej. los CRUDs dentro de Gestión).
 * Ahí el botón Regresar sobra: la navegación la da el menú de la página que la contiene.
 */
export const EmbebidoContext = createContext(false);
export const useEmbebido = () => useContext(EmbebidoContext);
