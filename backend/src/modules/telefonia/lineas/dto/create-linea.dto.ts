import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateLineaDto {
  @IsNotEmpty({ message: 'El número de línea es obligatorio' })
  @IsString()
  numero: string;

  @IsNotEmpty({ message: 'El plan_id es obligatorio' })
  @IsNumber()
  plan_id: number;

  @IsOptional()
  @IsNumber()
  personal_id?: number;

  @IsOptional()
  @IsNumber()
  activo_id?: number;

  @IsOptional()
  @IsString()
  estado?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;
}

export interface DatosLinea {
  numero?: string;
  plan_id?: number | string;
  personal_id?: number | string | null;
  activo_id?: number | string | null;
  estado?: string;
  observaciones?: string;
  fecha_asignacion?: string;
}

export interface EstadoCelularDto {
  estado_operativo: string;
  accesorios?: string;
  motivo?: string;
}
