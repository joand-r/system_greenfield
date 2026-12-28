import { IsIn, IsInt, IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import { TIPOS_PERSONAL, type TipoPersonal } from '@/common/tipos/personal';

export class CreatePersonalDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  nombre: string;

  @IsOptional()
  @IsInt()
  cargo_id?: number;

  @IsOptional()
  @IsString()
  departamento?: string;

  @IsOptional()
  @IsString()
  cargo?: string;

  @IsOptional()
  @IsString()
  ci?: string;

  @IsOptional()
  @IsString()
  zona?: string;

  @IsOptional()
  @IsIn(['ACTIVO', 'INACTIVO'], { message: 'Estado inválido' })
  estado?: string;

  @IsOptional()
  @IsIn([...TIPOS_PERSONAL], { message: 'Tipo de personal inválido' })
  tipo?: TipoPersonal;

  @IsOptional()
  @IsObject()
  ficha?: Record<string, unknown>;
}
