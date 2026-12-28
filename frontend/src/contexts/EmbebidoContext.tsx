import { createContext, useContext } from 'react';

export const EmbebidoContext = createContext(false);
export const useEmbebido = () => useContext(EmbebidoContext);
