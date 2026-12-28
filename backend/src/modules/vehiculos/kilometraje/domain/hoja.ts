import { aFechaIso, aKm, normalizarPlaca } from './lecturas';

export const COLUMNAS_HOJA = [
  'ID_RENDICION',
  'FECHA_DOCUMENTO',
  'FECHA_REGISTRO',
  'RESPONSABLE',
  'KM',
  'PLACA',
] as const;

export interface FilaHoja {
  fuenteId: string;
  placa: string | null;
  km: number | null;
  fecha: string;
  responsable: string | null;
}

const vacio = (v: unknown) => v === null || v === undefined || String(v).trim() === '';

export const convertirFilas = (columnas: Record<(typeof COLUMNAS_HOJA)[number], unknown[]>): FilaHoja[] => {
  const total = Math.max(...COLUMNAS_HOJA.map((c) => columnas[c].length));
  const filas: FilaHoja[] = [];
  const vistos = new Set<string>();
  for (let i = 0; i < total; i++) {
    const id = String(columnas.ID_RENDICION[i] ?? '').trim();
    if (!id || vacio(columnas.KM[i]) || vistos.has(id)) continue;
    const fecha = aFechaIso(columnas.FECHA_DOCUMENTO[i]) ?? aFechaIso(columnas.FECHA_REGISTRO[i]);
    if (!fecha) continue;
    vistos.add(id);
    const responsable = String(columnas.RESPONSABLE[i] ?? '').trim();
    filas.push({
      fuenteId: id,
      placa: normalizarPlaca(columnas.PLACA[i]),
      km: aKm(columnas.KM[i]),
      fecha,
      responsable: responsable || null,
    });
  }
  return filas;
};
