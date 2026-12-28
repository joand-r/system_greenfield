import type { VehiculoInfo } from './types';

export type CategoriaInfo = 'CON_DOCS' | 'SIN_DOCS';

export const categoriaInfo = (v: VehiculoInfo): CategoriaInfo => (v.docs_total ? 'CON_DOCS' : 'SIN_DOCS');
