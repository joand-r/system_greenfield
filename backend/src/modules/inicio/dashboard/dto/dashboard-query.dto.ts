import { IsDateString, IsInt, IsOptional } from 'class-validator';

export class DashboardQueryDto {
  @IsOptional()
  @IsDateString({}, { message: 'Fecha "desde" inválida' })
  desde?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Fecha "hasta" inválida' })
  hasta?: string;

  @IsOptional()
  @IsInt()
  activo_id?: number;
}
