import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateMovimientoDto {
  @IsNotEmpty({ message: 'El activo es requerido' })
  @IsNumber()
  activo_id: number;

  @IsNotEmpty({ message: 'El lugar de origen es requerido' })
  @IsNumber()
  lugar_origen_id: number;

  @IsOptional()
  @IsNumber()
  lugar_destino_id?: number;

  @IsOptional()
  fecha_movimiento?: unknown;

  @IsNotEmpty({ message: 'El responsable es requerido' })
  @IsString()
  responsable: string;

  @IsOptional()
  @IsString()
  observaciones?: string;

  @IsOptional()
  @IsString()
  estado?: string;
}
