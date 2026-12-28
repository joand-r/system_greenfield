import { IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';
import { TipoActivo, EstadoActivo, ClasificacionActivo } from '../entities/activo.entity';

export class CreateActivoDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  nombre: string;

  @IsNotEmpty({ message: 'El tipo de activo es obligatorio' })
  @IsString()
  tipo_activo: TipoActivo;

  @IsOptional()
  @IsString()
  clasificacion?: ClasificacionActivo;

  @IsOptional()
  @IsString()
  serie?: string;

  @IsOptional()
  @IsString()
  imagen?: string;

  @IsOptional()
  @IsString()
  estado?: EstadoActivo;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  fecha_adquision?: unknown;

  @IsOptional()
  costo_adquision?: unknown;

  @IsOptional()
  @IsString()
  tipo_constancia?: string;

  @IsOptional()
  @IsString()
  nro_constancia?: string;

  @IsNotEmpty({ message: 'El lugar es obligatorio' })
  @IsNumber()
  lugar_id: number;

  @IsOptional()
  @IsNumber()
  marca_id?: number;

  @IsOptional()
  @IsNumber()
  proveedor_id?: number;

  @IsOptional()
  datos_especificos?: Record<string, unknown>;
}
