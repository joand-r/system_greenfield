import { IsDateString, IsInt, IsOptional } from 'class-validator';

export class DashboardQueryDto {
  /** Inicio del período (YYYY-MM-DD). Por defecto: hace 6 meses */
  @IsOptional()
  @IsDateString({}, { message: 'Fecha "desde" inválida' })
  desde?: string;

  /** Fin del período (YYYY-MM-DD). Por defecto: hoy */
  @IsOptional()
  @IsDateString({}, { message: 'Fecha "hasta" inválida' })
  hasta?: string;

  /** Limita todo a una camioneta */
  @IsOptional()
  @IsInt()
  activo_id?: number;
}
