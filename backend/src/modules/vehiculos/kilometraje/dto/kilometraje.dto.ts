import { IsIn } from 'class-validator';

export const ACCIONES_REVISION = ['APROBAR', 'DESCARTAR', 'RESTAURAR'] as const;
export type AccionRevision = (typeof ACCIONES_REVISION)[number];

export class RevisarLecturaDto {
  @IsIn(ACCIONES_REVISION, { message: 'La acción debe ser APROBAR, DESCARTAR o RESTAURAR' })
  accion: AccionRevision;
}
