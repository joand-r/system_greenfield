import { IsDateString, IsInt, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

/** Lo que el operador completa de una camioneta en el Reporte de detalles: se envía solicitud_id o actividad_id */
export class GuardarSeguimientoDto {
  @IsOptional()
  @IsInt()
  solicitud_id?: number;

  @IsOptional()
  @IsInt()
  actividad_id?: number;

  /** YYYY-MM-DD; null o vacío la borra */
  @ValidateIf((o) => o.fecha_entrega_estimada)
  @IsDateString({}, { message: 'La fecha de entrega no es válida' })
  fecha_entrega_estimada?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Las observaciones son muy largas (máximo 1000 caracteres)' })
  observaciones?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: '"Se quedó en" es muy largo (máximo 1000 caracteres)' })
  se_quedo_en?: string | null;
}
