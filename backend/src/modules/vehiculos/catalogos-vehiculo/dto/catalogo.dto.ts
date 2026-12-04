import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const ESTADOS = ['ACTIVO', 'INACTIVO'];

export class CreateAccesorioDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  @MaxLength(100)
  nombre: string;

  /** Tipo de vehículo al que aplica (vacío = a todos) */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipo_vehiculo?: string;

  @IsOptional()
  @IsString()
  detalle?: string;

  @IsOptional()
  @IsIn(ESTADOS, { message: 'Estado inválido (ACTIVO o INACTIVO)' })
  estado?: string;
}

export class CreateTipoMantenimientoDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  @MaxLength(100)
  nombre: string;

  @IsOptional()
  @IsString()
  detalle?: string;

  @IsOptional()
  @IsIn(ESTADOS, { message: 'Estado inválido (ACTIVO o INACTIVO)' })
  estado?: string;
}

export class CreateTallerDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  @MaxLength(150)
  nombre: string;

  @IsNotEmpty({ message: 'La dirección es obligatoria' })
  @IsString()
  @MaxLength(255)
  direccion: string;

  @IsOptional()
  @IsIn(ESTADOS, { message: 'Estado inválido (ACTIVO o INACTIVO)' })
  estado?: string;
}
