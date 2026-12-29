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

export interface DiagnosticoHoja {
  filasEnHoja: number;
  ultimaFilaConDatos: number;
  conKm: number;
  leidas: number;
  sinId: number;
  idRepetido: number;
  sinFecha: number;
  filasSinFecha: number[];
  ejemplosFecha: string[];
  ultimaFilaLeida: number | null;
  eliminadas: number;
  eliminacionOmitida: number;
}

const vacio = (v: unknown) => v === null || v === undefined || String(v).trim() === '';

const MUESTRAS = 10;

export const convertirFilasConDiagnostico = (
  columnas: Record<(typeof COLUMNAS_HOJA)[number], unknown[]>,
): { filas: FilaHoja[]; diagnostico: DiagnosticoHoja } => {
  const total = Math.max(...COLUMNAS_HOJA.map((c) => columnas[c].length));
  const filas: FilaHoja[] = [];
  const vistos = new Set<string>();
  const d: DiagnosticoHoja = {
    filasEnHoja: total,
    ultimaFilaConDatos: total + 1,
    conKm: 0,
    leidas: 0,
    sinId: 0,
    idRepetido: 0,
    sinFecha: 0,
    filasSinFecha: [],
    ejemplosFecha: [],
    ultimaFilaLeida: null,
    eliminadas: 0,
    eliminacionOmitida: 0,
  };
  for (let i = 0; i < total; i++) {
    if (vacio(columnas.KM[i])) continue;
    d.conKm++;
    const id = String(columnas.ID_RENDICION[i] ?? '').trim();
    if (!id) {
      d.sinId++;
      continue;
    }
    if (vistos.has(id)) {
      d.idRepetido++;
      continue;
    }
    const fecha = aFechaIso(columnas.FECHA_DOCUMENTO[i]) ?? aFechaIso(columnas.FECHA_REGISTRO[i]);
    if (!fecha) {
      d.sinFecha++;
      if (d.filasSinFecha.length < MUESTRAS) {
        d.filasSinFecha.push(i + 2);
        const crudo = String(columnas.FECHA_DOCUMENTO[i] ?? columnas.FECHA_REGISTRO[i] ?? '').trim();
        d.ejemplosFecha.push(crudo.slice(0, 40) || '(vacía)');
      }
      continue;
    }
    vistos.add(id);
    const responsable = String(columnas.RESPONSABLE[i] ?? '').trim();
    filas.push({
      fuenteId: id,
      placa: normalizarPlaca(columnas.PLACA[i]),
      km: aKm(columnas.KM[i]),
      fecha,
      responsable: responsable || null,
    });
    d.ultimaFilaLeida = i + 2;
  }
  d.leidas = filas.length;
  return { filas, diagnostico: d };
};

export const convertirFilas = (columnas: Record<(typeof COLUMNAS_HOJA)[number], unknown[]>): FilaHoja[] =>
  convertirFilasConDiagnostico(columnas).filas;
