import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePersonalDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  nombre: string;

  /** Cargo elegido del catálogo (Gestión → Departamentos y cargos) */
  @IsOptional()
  @IsInt()
  cargo_id?: number;

  /** Alternativa: por nombre (se busca o crea en el catálogo) */
  @IsOptional()
  @IsString()
  departamento?: string;

  @IsOptional()
  @IsString()
  cargo?: string;

  @IsOptional()
  @IsString()
  ci?: string;

  /** Zona asignada (se imprime en el acta de entrega de vehículo) */
  @IsOptional()
  @IsString()
  zona?: string;

  @IsOptional()
  @IsIn(['ACTIVO', 'INACTIVO'], { message: 'Estado inválido' })
  estado?: string;
}

export class UpdatePersonalDto extends CreatePersonalDto {}
