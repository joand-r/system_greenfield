import { IsNotEmpty, IsString, IsIn, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { TipoLugar } from '../entities/lugar.entity';

export class CreateLugarDto {
  @IsNotEmpty({ message: 'El nombre es requerido' })
  @IsString()
  nombre: string;

  @IsNotEmpty({ message: 'La inicial es requerida' })
  @IsString()
  inicial: string;

  @IsNotEmpty({ message: 'El tipo es requerido' })
  @IsIn(['VIVIENDA', 'OFICINA', 'ALMACEN', 'CENTER', 'PROPIEDAD'], {
    message: 'Tipo de lugar inválido (VIVIENDA, OFICINA, ALMACEN, CENTER, PROPIEDAD)',
  })
  tipo: TipoLugar;

  // ── Datos del center (solo se usan cuando tipo = CENTER) ──
  @IsOptional() @IsString() zona?: string | null;
  @IsOptional() @IsNumber({}, { message: 'La superficie debe ser un número' }) @Min(0) superficie_ha?: number | null;
  @IsOptional() @IsString() suelo?: string | null;
  @IsOptional() @IsNumber({}, { message: 'La latitud debe ser un número' }) @Min(-90) @Max(90) gps_lat?: number | null;
  @IsOptional() @IsNumber({}, { message: 'La longitud debe ser un número' }) @Min(-180) @Max(180) gps_lng?: number | null;
  @IsOptional() @IsString() descripcion?: string | null;
  /** Personal responsable del center */
  @IsOptional() @IsNumber() responsable_id?: number | null;
}

export class UpdateLugarDto extends CreateLugarDto {}
