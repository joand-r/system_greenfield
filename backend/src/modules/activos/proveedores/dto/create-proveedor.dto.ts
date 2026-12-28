import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateProveedorDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  nit?: string;

  @IsOptional()
  @IsBoolean()
  es_fabricante?: boolean;

  @IsOptional()
  @IsBoolean()
  es_comercializador?: boolean;
}

export class UpdateProveedorDto extends CreateProveedorDto {}
