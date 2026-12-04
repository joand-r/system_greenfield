import { IsOptional, IsString, IsIn } from 'class-validator';

export class QueryActivoDto {
  @IsOptional()
  @IsString()
  tipo_activo?: string;

  @IsOptional()
  @IsString()
  lugar_id?: string;

  @IsOptional()
  @IsIn(['servicio', 'bajas', 'transferidos', 'todos'])
  vista?: string;

  @IsOptional()
  @IsString()
  clasificacion?: string;
}
