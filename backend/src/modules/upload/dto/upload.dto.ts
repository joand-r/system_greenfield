import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class SubirImagenDto {
  @IsString()
  @IsNotEmpty({ message: 'No se proporcionó ninguna imagen' })
  image: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  folder?: string;
}

export class SubirDocumentoDto {
  @IsString()
  @IsNotEmpty({ message: 'No se proporcionó ningún archivo' })
  file: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  folder?: string;
}
