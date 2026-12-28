import { IsInt, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class SubirDocumentoDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  nombre: string;

  @IsOptional()
  @IsInt()
  actividad_id?: number;
}
