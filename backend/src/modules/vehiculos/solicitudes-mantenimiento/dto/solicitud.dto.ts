import { Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsBoolean, IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Min, ValidateNested,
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

/** Lo que llena el comercial en "Solicitud de mantenimiento y reparación" */
export class CrearSolicitudDto {
  @IsInt()
  @Min(0, { message: 'El kilometraje no es válido' })
  kilometraje: number;

  @IsBoolean()
  es_rutinario: boolean;

  @IsBoolean()
  es_reparacion: boolean;

  /** Servicio menor: sin hoja, firma ni agenda; queda listo para ingresar al taller */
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

/** Valida la firma y agenda con el taller en un solo paso */
export class AgendarSolicitudDto extends ReservarSolicitudDto {
  /** Foto o escaneo de la hoja firmada (opcional) */
  @IsOptional()
  @IsString()
  firmado_url?: string;
}

export class RechazarSolicitudDto {
  @IsString()
  @IsNotEmpty({ message: 'Escribe el motivo del rechazo' })
  motivo: string;
}
