import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateMarcaDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  descripcion?: string;
}

export class UpdateMarcaDto extends CreateMarcaDto {}
