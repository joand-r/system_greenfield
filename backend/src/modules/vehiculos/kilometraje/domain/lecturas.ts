export const DIAS_AL_DIA = 7;
export const SALTO_MAXIMO_POR_DIA = 1500;

export type EstadoLectura = 'VALIDA' | 'REVISAR' | 'DESCARTADA';
export type MotivoRevision = 'SIN_PLACA' | 'PLACA_DESCONOCIDA' | 'KM_INVALIDO' | 'KM_BAJA' | 'KM_SALTO';

export interface LecturaEntrada {
  id: number;
  activoId: number | null;
  placa: string | null;
  km: number | null;
  fecha: string;
  fuenteId: string;
  revision: 'APROBADA' | 'DESCARTADA' | null;
}

export interface LecturaEvaluada {
  id: number;
  estado: EstadoLectura;
  motivo: MotivoRevision | null;
}

export const normalizarPlaca = (v: unknown): string | null => {
  const t = String(v ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  return t || null;
};

export const aKm = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).trim().replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return null;
  return n;
};

const fechaValida = (a: number, m: number, d: number): string | null => {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

export const aFechaIso = (v: unknown): string | null => {
  if (typeof v === 'number' && Number.isFinite(v)) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000);
    return d.toISOString().slice(0, 10);
  }
  const t = String(v ?? '').trim();
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t);
  if (iso) return fechaValida(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const dmy = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})(?!\d)/.exec(t);
  if (dmy) {
    const anio = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    return fechaValida(anio, Number(dmy[2]), Number(dmy[1]));
  }
  return null;
};

const dias = (desde: string, hasta: string) => Math.round((Date.parse(hasta) - Date.parse(desde)) / 86400000);

export const diasDesde = (fecha: string, hoy: string): number => Math.max(0, dias(fecha, hoy));

const PESO_APROBADA = 1_000_000;

const serieCoherente = (lista: LecturaEntrada[]): Set<number> => {
  const n = lista.length;
  const mejor: number[] = new Array(n).fill(0);
  const previa: number[] = new Array(n).fill(-1);
  const forzada = lista.map((l) => l.revision === 'APROBADA');
  for (let i = 0; i < n; i++) {
    let base = 0;
    for (let j = 0; j < i; j++) {
      const libre = forzada[i] || forzada[j];
      const km = lista[i].km as number;
      const kmAntes = lista[j].km as number;
      const maximo = Math.max(SALTO_MAXIMO_POR_DIA, dias(lista[j].fecha, lista[i].fecha) * SALTO_MAXIMO_POR_DIA);
      const compatible = libre || (km >= kmAntes && km - kmAntes <= maximo);
      if (compatible && mejor[j] > base) {
        base = mejor[j];
        previa[i] = j;
      }
    }
    mejor[i] = base + (forzada[i] ? PESO_APROBADA : 1);
  }
  let fin = -1;
  for (let i = 0; i < n; i++) if (fin < 0 || mejor[i] > mejor[fin]) fin = i;
  const serie = new Set<number>();
  for (let i = fin; i >= 0; i = previa[i]) serie.add(i);
  return serie;
};

export const evaluarLecturas = (lecturas: LecturaEntrada[]): LecturaEvaluada[] => {
  const resultado = new Map<number, LecturaEvaluada>();
  const porVehiculo = new Map<number, LecturaEntrada[]>();

  for (const l of lecturas) {
    if (l.revision === 'DESCARTADA') {
      resultado.set(l.id, { id: l.id, estado: 'DESCARTADA', motivo: null });
    } else if (!l.placa) {
      resultado.set(l.id, { id: l.id, estado: 'REVISAR', motivo: 'SIN_PLACA' });
    } else if (l.activoId === null) {
      resultado.set(l.id, { id: l.id, estado: 'REVISAR', motivo: 'PLACA_DESCONOCIDA' });
    } else if (l.km === null) {
      resultado.set(l.id, { id: l.id, estado: 'REVISAR', motivo: 'KM_INVALIDO' });
    } else {
      const lista = porVehiculo.get(l.activoId) ?? [];
      lista.push(l);
      porVehiculo.set(l.activoId, lista);
    }
  }

  for (const lista of porVehiculo.values()) {
    lista.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.fuenteId.localeCompare(b.fuenteId));
    const enSerie = serieCoherente(lista);
    let ultimoKm: number | null = null;
    lista.forEach((l, i) => {
      const km = l.km as number;
      if (enSerie.has(i)) {
        resultado.set(l.id, { id: l.id, estado: 'VALIDA', motivo: null });
        ultimoKm = km;
        return;
      }
      const motivo: MotivoRevision = ultimoKm !== null && km < ultimoKm ? 'KM_BAJA' : 'KM_SALTO';
      resultado.set(l.id, { id: l.id, estado: 'REVISAR', motivo });
    });
  }

  return lecturas.map((l) => resultado.get(l.id) as LecturaEvaluada);
};

export type SituacionKm = 'AL_DIA' | 'DESACTUALIZADA' | 'SIN_LECTURAS';

export const situacionKm = (ultimaFecha: string | null, hoy: string): SituacionKm => {
  if (!ultimaFecha) return 'SIN_LECTURAS';
  return diasDesde(ultimaFecha, hoy) <= DIAS_AL_DIA ? 'AL_DIA' : 'DESACTUALIZADA';
};
