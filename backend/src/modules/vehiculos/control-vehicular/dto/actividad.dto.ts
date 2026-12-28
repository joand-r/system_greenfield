import {
  ArrayMaxSize,
  MaxLength,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const MSG_HORA = 'La hora debe tener formato HH:mm';

export class ActividadBaseDto {
  @IsInt({ message: 'Selecciona el vehículo' })
  activo_id: number;

  @IsOptional()
  @IsInt({ message: 'Selecciona a la persona' })
  personal_id?: number;

  @IsInt({ message: 'El kilometraje debe ser un número entero' })
  @Min(0, { message: 'El kilometraje no puede ser negativo' })
  kilometraje: number;

  @IsOptional()
  @IsString()
  motivo?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30, { message: 'Máximo 30 fotos por actividad' })
  @IsString({ each: true })
  fotos?: string[];
}

class PeriodoDto extends ActividadBaseDto {
  @IsDateString({}, { message: 'Fecha de inicio inválida' })
  fecha_inicio: string;

  @Matches(HORA, { message: MSG_HORA })
  hora_inicio: string;

  @IsOptional()
  @IsDateString({}, { message: 'Fecha de fin inválida' })
  fecha_fin?: string;

  @IsOptional()
  @Matches(HORA, { message: MSG_HORA })
  hora_fin?: string;
}

export class CrearPrestamoDto extends PeriodoDto {}

export class VehiculoTerceroDto {
  @IsIn(['VEHICULO'], { message: 'Tipo de tercero inválido' })
  tipo: 'VEHICULO';

  @IsString()
  @IsNotEmpty({ message: 'Indica el nombre del conductor del vehículo tercero' })
  conductor_nombre: string;

  @IsString()
  @IsNotEmpty({ message: 'Indica la licencia del conductor del vehículo tercero' })
  licencia: string;

  @IsString()
  @IsNotEmpty({ message: 'Indica la placa del vehículo tercero' })
  placa: string;
}

export class CrearSiniestroDto extends ActividadBaseDto {
  @IsDateString({}, { message: 'Fecha del siniestro inválida' })
  fecha: string;

  @Matches(HORA, { message: MSG_HORA })
  hora: string;

  @IsString()
  @IsNotEmpty({ message: 'Indica el lugar del siniestro' })
  lugar: string;

  @IsBoolean()
  conductor_es_comercial: boolean;

  @IsOptional()
  @IsString()
  conductor_nombre?: string;

  @IsString()
  @IsNotEmpty({ message: 'Indica la licencia del conductor' })
  conductor_licencia: string;

  @IsOptional()
  @IsString()
  licencia_foto_url?: string;

  @IsBoolean()
  danio_tercero: boolean;

  @IsOptional()
  @IsIn(['PUBLICO', 'PRIVADO', 'AMBOS'], { message: 'El daño debe ser PUBLICO, PRIVADO o AMBOS' })
  danio_tipo?: 'PUBLICO' | 'PRIVADO' | 'AMBOS';

  @IsOptional()
  @IsString()
  danio_descripcion?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Máximo 10 vehículos de terceros' })
  @ValidateNested({ each: true })
  @Type(() => VehiculoTerceroDto)
  terceros?: VehiculoTerceroDto[];
}

export class AccesorioRevisionDto {
  @IsInt()
  accesorio_id: number;

  @IsBoolean()
  tiene: boolean;
}

export class CrearRevisionDto extends ActividadBaseDto {
  @IsDateString({}, { message: 'Fecha inválida' })
  fecha: string;

  @IsString({ message: 'Escribe el detalle de la revisión' })
  @IsNotEmpty({ message: 'Escribe el detalle de la revisión' })
  @MaxLength(2000, { message: 'El detalle de la revisión es muy largo (máx. 2000 caracteres)' })
  detalle: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AccesorioRevisionDto)
  accesorios: AccesorioRevisionDto[];
}

export class DetalleMantenimientoDto {
  @IsInt()
  tipo_mantenimiento_id: number;

  @IsOptional()
  @IsString()
  nota?: string;
}

export class CrearMantenimientoDto extends PeriodoDto {
  @IsOptional()
  @IsString()
  observacion?: string;

  @IsInt({ message: 'Selecciona el taller' })
  taller_id: number;

  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => DetalleMantenimientoDto)
  detalles: DetalleMantenimientoDto[];
}

export class CerrarActividadDto {
  @IsDateString({}, { message: 'Fecha de fin inválida' })
  fecha_fin: string;

  @Matches(HORA, { message: MSG_HORA })
  hora_fin: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  km_devolucion?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'Las observaciones no pueden pasar de 2000 caracteres' })
  observaciones?: string;
}

export class ValidarDetalleDto {
  @IsInt()
  id: number;

  @IsBoolean()
  realizado: boolean;
}

export class TrabajoExtraDto {
  @IsInt({ message: 'Elige el tipo de trabajo' })
  tipo_mantenimiento_id: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  nota?: string;
}

export class ValidarMantenimientoDto {
  @IsIn(['VALIDADO', 'OBSERVADO'], { message: 'El resultado debe ser VALIDADO u OBSERVADO' })
  resultado: 'VALIDADO' | 'OBSERVADO';

  @IsOptional()
  @IsString()
  nota?: string;

  @IsOptional()
  @IsString()
  factura_url?: string;

  @IsOptional()
  @IsString()
  detalle_url?: string;

  @IsOptional()
  @IsNumber({}, { message: 'El monto de la factura debe ser un número' })
  @Min(0)
  factura_monto?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ValidarDetalleDto)
  detalles: ValidarDetalleDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => TrabajoExtraDto)
  extras?: TrabajoExtraDto[];
}

export class ActaFirmadaDto {
  @IsString({ message: 'Sube la foto o PDF del acta firmada' })
  @IsNotEmpty({ message: 'Sube la foto o PDF del acta firmada' })
  @MaxLength(500)
  url: string;
}

export class ChecklistItemDto {
  @IsInt()
  accesorio_id: number;

  @IsBoolean()
  tiene: boolean;
}

export class CrearEntregaDto {
  @IsInt({ message: 'Selecciona el vehículo' })
  activo_id: number;

  @IsInt({ message: 'Selecciona a quién se entrega el vehículo' })
  personal_id: number;

  @IsDateString({}, { message: 'Fecha de entrega inválida' })
  fecha: string;

  @Matches(HORA, { message: MSG_HORA })
  hora: string;

  @IsInt({ message: 'El kilometraje debe ser un número entero' })
  @Min(0, { message: 'El kilometraje no puede ser negativo' })
  kilometraje: number;

  @IsString()
  @IsNotEmpty({ message: 'Indica la C.I. de la persona' })
  ci: string;

  @IsString()
  @IsNotEmpty({ message: 'Indica el cargo de la persona' })
  cargo: string;

  @IsString()
  @IsNotEmpty({ message: 'Indica la zona asignada' })
  zona: string;

  @IsInt({ message: 'Indica la capacidad de carga en kg' })
  @Min(1, { message: 'La capacidad de carga debe ser mayor a 0' })
  capacidad_carga_kg: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistItemDto)
  accesorios: ChecklistItemDto[];

  @IsBoolean() cond_funcionamiento: boolean;
  @IsBoolean() cond_sin_danos: boolean;

  @IsOptional()
  @IsString()
  observaciones?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Máximo 10 fotos por actividad' })
  @IsString({ each: true })
  fotos?: string[];
}

export class CrearBajaDto {
  @IsInt({ message: 'Selecciona el vehículo' })
  activo_id: number;

  @IsDateString({}, { message: 'Fecha de baja inválida' })
  fecha: string;

  @Matches(HORA, { message: MSG_HORA })
  hora: string;

  @IsInt({ message: 'El kilometraje debe ser un número entero' })
  @Min(0, { message: 'El kilometraje no puede ser negativo' })
  kilometraje: number;

  @IsOptional()
  @IsString()
  motivo?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistItemDto)
  accesorios: ChecklistItemDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Máximo 10 fotos por actividad' })
  @IsString({ each: true })
  fotos?: string[];
}

export class CrearIncidenciaDto {
  @IsInt({ message: 'Selecciona la camioneta' })
  activo_id: number;

  @IsString()
  @IsNotEmpty({ message: 'Describe brevemente lo que viste' })
  @MaxLength(500, { message: 'La descripción es muy larga (máximo 500 caracteres)' })
  descripcion: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'Máximo 10 fotos por actividad' })
  @IsString({ each: true })
  fotos?: string[];

  @IsOptional()
  @IsDateString({}, { message: 'Fecha inválida' })
  fecha?: string;

  @IsOptional()
  @Matches(HORA, { message: MSG_HORA })
  hora?: string;
}

export interface DatosIncidencia extends CrearIncidenciaDto {
  personal_id?: number;
  kilometraje: number;
  motivo?: string;
}
