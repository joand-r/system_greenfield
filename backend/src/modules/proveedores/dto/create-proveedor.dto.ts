import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateProveedorDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  nombre: string;

  /** Opcional: un obtentor o fabricante de semilla puede no tener NIT */
  @IsOptional()
  @IsString()
  nit?: string;

  /** Fabrica o desarrolla productos y semillas */
  @IsOptional()
  @IsBoolean()
  es_fabricante?: boolean;

  /** Comercializa productos */
  @IsOptional()
  @IsBoolean()
  es_comercializador?: boolean;
}

export class UpdateProveedorDto extends CreateProveedorDto {}
