import { ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** Imagen del center en base64 (data URL). Una por center. */
export class ImagenCenterDto {
  @IsNotEmpty({ message: 'Falta la imagen' })
  @IsString()
  image: string;
}

export class LoteDto {
  @IsInt() @Min(1) numero: number;

  @IsOptional() @IsString() @MaxLength(100) nombre?: string | null;

  @IsInt({ message: 'Las franjas deben ser un número entero' }) @Min(1) @Max(500) n_franjas: number;

  @IsOptional() @IsInt() @Min(1) @Max(26) n_columnas?: number;

  @IsOptional() @IsIn(['X', 'Y'], { message: 'El eje de las franjas es X o Y' }) eje_franjas?: string;

  /** Puntos [x, y] en proporción 0..1 del ancho y alto de la imagen */
  @IsArray() @ArrayMinSize(3, { message: 'El contorno necesita al menos 3 puntos' }) contorno: number[][];

  @IsOptional() superficie_ha?: number | null;

  @IsOptional() @IsIn(['ACTIVO', 'INACTIVO']) estado?: string;
}

export class FaseDto {
  @IsInt() campania_id: number;
  @IsNotEmpty({ message: 'El nombre de la fase es obligatorio' }) @IsString() @MaxLength(100) nombre: string;
  @IsInt() @Min(1) franja_desde: number;
  @IsInt() @Min(1) franja_hasta: number;
  @IsIn(['ENSAYO', 'COBERTURA', 'PASTURA'], { message: 'Uso inválido (ENSAYO, COBERTURA, PASTURA)' }) uso: string;
  @IsOptional() @IsString() @MaxLength(255) nota?: string | null;
}

export class CampaniaDto {
  @IsNotEmpty({ message: 'El nombre es obligatorio' }) @IsString() @MaxLength(100) nombre: string;
  @IsIn(['V', 'I'], { message: 'Ciclo inválido (V = Verano, I = Invierno)' }) ciclo: string;
  @IsInt() @Min(0) @Max(99) anio: number;
  @IsOptional() @IsString() fecha_inicio?: string | null;
  @IsOptional() @IsString() fecha_fin?: string | null;
}
