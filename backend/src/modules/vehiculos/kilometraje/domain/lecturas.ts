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

export const aFechaIso = (v: unknown): string | null => {
  if (typeof v === 'number' && Number.isFinite(v)) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000);
    return d.toISOString().slice(0, 10);
  }
  const t = String(v ?? '').trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return null;
};

const dias = (desde: string, hasta: string) => Math.round((Date.parse(hasta) - Date.parse(desde)) / 86400000);

export const diasDesde = (fecha: string, hoy: string): number => Math.max(0, dias(fecha, hoy));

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
    let ultimoKm: number | null = null;
    let ultimaFecha = '';
    for (const l of lista) {
      const km = l.km as number;
      let motivo: MotivoRevision | null = null;
      if (l.revision !== 'APROBADA' && ultimoKm !== null) {
        if (km < ultimoKm) motivo = 'KM_BAJA';
        else if (km - ultimoKm > Math.max(SALTO_MAXIMO_POR_DIA, dias(ultimaFecha, l.fecha) * SALTO_MAXIMO_POR_DIA)) {
          motivo = 'KM_SALTO';
        }
      }
      if (motivo) {
        resultado.set(l.id, { id: l.id, estado: 'REVISAR', motivo });
      } else {
        resultado.set(l.id, { id: l.id, estado: 'VALIDA', motivo: null });
        ultimoKm = km;
        ultimaFecha = l.fecha;
      }
    }
  }

  return lecturas.map((l) => resultado.get(l.id) as LecturaEvaluada);
};

export type SituacionKm = 'AL_DIA' | 'DESACTUALIZADA' | 'SIN_LECTURAS';

export const situacionKm = (ultimaFecha: string | null, hoy: string): SituacionKm => {
  if (!ultimaFecha) return 'SIN_LECTURAS';
  return diasDesde(ultimaFecha, hoy) <= DIAS_AL_DIA ? 'AL_DIA' : 'DESACTUALIZADA';
};
