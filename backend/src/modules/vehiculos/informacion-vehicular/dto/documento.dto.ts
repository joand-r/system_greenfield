import { IsInt, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Dato que acompaña al PDF al subirlo (llega como campo de formulario) */
export class SubirDocumentoDto {
  @IsString() @MinLength(1) @MaxLength(120)
  nombre: string;

  /** Si es el acta de una entrega: id de esa actividad */
  @IsOptional() @IsInt()
  actividad_id?: number;
}
