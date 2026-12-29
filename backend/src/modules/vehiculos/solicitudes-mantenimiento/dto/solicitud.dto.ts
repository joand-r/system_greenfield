import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const MSG_HORA = 'La hora debe tener el formato HH:mm';

export class TrabajoSolicitudDto {
  @IsInt()
  tipo_mantenimiento_id: number;

  @IsOptional()
  @IsString()
  nota?: string;
}

export class CrearSolicitudDto {
  @IsInt()
  @Min(0, { message: 'El kilometraje no es válido' })
  kilometraje: number;

  @IsBoolean()
  es_rutinario: boolean;

  @IsBoolean()
  es_reparacion: boolean;

  @IsOptional()
  @IsBoolean()
  es_menor?: boolean;

  @IsInt({ message: 'Elige el proveedor (taller)' })
  taller_id: number;

  @IsOptional()
  @IsString()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Elige al menos un servicio a realizar' })
  @ValidateNested({ each: true })
  @Type(() => TrabajoSolicitudDto)
  detalles: TrabajoSolicitudDto[];

  @IsOptional()
  @IsDateString({}, { message: 'La fecha en que se registró sin conexión no es válida' })
  creada_offline_en?: string;
}

export class ReservarSolicitudDto {
  @IsDateString({}, { message: 'Fecha de agenda inválida' })
  fecha_agenda: string;

  @Matches(HORA, { message: MSG_HORA })
  hora_agenda_inicio: string;

  @IsOptional()
  @Matches(HORA, { message: MSG_HORA })
  hora_agenda_fin?: string;
}

export class AgendarSolicitudDto extends ReservarSolicitudDto {
  @IsOptional()
  @IsString()
  firmado_url?: string;
}

export class RechazarSolicitudDto {
  @IsString()
  @IsNotEmpty({ message: 'Escribe el motivo del rechazo' })
  motivo: string;
}
