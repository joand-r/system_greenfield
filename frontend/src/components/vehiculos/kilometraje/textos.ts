import type { MotivoRevision, SituacionKm } from '../../../services/vehiculos/kilometraje.service';
import type { TonoFila } from '../../ui/TablaDatos';

export const ETIQUETA_MOTIVO: Record<MotivoRevision, string> = {
  SIN_PLACA: 'Sin placa',
  PLACA_DESCONOCIDA: 'Placa no registrada',
  KM_INVALIDO: 'Km no válido',
  KM_BAJA: 'Km menor al anterior',
  KM_SALTO: 'Salto de km muy grande',
};

export const PUEDE_APROBARSE: MotivoRevision[] = ['KM_BAJA', 'KM_SALTO'];

export const SITUACION: Record<SituacionKm, { tono: TonoFila; texto: string }> = {
  AL_DIA: { tono: 'ok', texto: 'Al día' },
  DESACTUALIZADA: { tono: 'aviso', texto: 'Desactualizado' },
  SIN_LECTURAS: { tono: 'neutro', texto: 'Sin lecturas' },
};

export const km = (n: number | null | undefined): string => (n == null ? '—' : `${n.toLocaleString('es-BO')} km`);

export const haceDias = (dias: number | null): string => {
  if (dias == null) return '';
  if (dias === 0) return 'hoy';
  return dias === 1 ? 'hace 1 día' : `hace ${dias} días`;
};
