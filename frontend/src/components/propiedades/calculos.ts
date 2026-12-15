import type { DatosPropiedades } from '../../services/propiedades/usePropiedades';
import type { Item } from './types';

export interface ResumenItem {
  item: Item;
  total: number;
  bajo: boolean;
  sin: boolean;
}

/** Cada ítem con movimiento en las propiedades que se están viendo: su stock total y si está bajo el mínimo */
export const resumenItems = (p: DatosPropiedades): ResumenItem[] => {
  const ids = new Set(p.depositosAlcance.map((d) => d.id));
  const total = new Map<number, number>();
  p.stock.forEach((v, k) => {
    const [d, i] = k.split(':').map(Number);
    if (ids.has(d)) total.set(i, (total.get(i) ?? 0) + v);
  });
  return p.e.items
    .filter((i) => i.activo && total.has(i.id))
    .map((item) => {
      const t = Math.round((total.get(item.id) ?? 0) * 1000) / 1000;
      return { item, total: t, bajo: t > 0 && t < item.stockMinimo, sin: t <= 0 };
    });
};

/** Cuántos envases son: 60 L en bidones de 20 L → "3 bidones" (solo si el ítem sigue envases) */
export const textoEnvases = (p: DatosPropiedades, item: Item, cantidad: number): string | null => {
  if (!item.envase?.seguirEnvases || item.envase.contenido <= 0) return null;
  const n = cantidad / item.envase.contenido;
  return `≈ ${Number(n.toFixed(1)).toLocaleString('es-BO')} × ${p.lista(item.envase.unidadCompraId).toLowerCase()} de ${item.envase.contenido}`;
};
