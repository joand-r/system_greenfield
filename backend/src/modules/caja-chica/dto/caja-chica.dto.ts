import { IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';

const PERIODO = /^[0-9]{4}-(0[1-9]|1[0-2])$/;
const MSG_PERIODO = 'El mes debe tener el formato AAAA-MM';

/** Lo que llena el responsable al registrar un gasto */
export class CrearGastoDto {
  @IsInt({ message: 'Elige la caja' })
  caja_id: number;

  @IsDateString({}, { message: 'Fecha inválida' })
  fecha: string;

  @IsInt({ message: 'Elige el tipo de gasto' })
  tipo_gasto_id: number;

  /** Solo se piden en los tipos de gasto que lo indican */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  origen?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  destino?: string;

  @IsString()
  @IsNotEmpty({ message: 'Escribe el detalle del gasto' })
  @MaxLength(500)
  detalle: string;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El monto no es válido' })
  @Min(0.01, { message: 'El monto debe ser mayor a cero' })
  monto: number;

  /** Qué constancia respalda el gasto: una factura, o un recibo (del proveedor o generado por la empresa) */
  @IsIn(['FACTURA', 'RECIBO'], { message: 'Elige el tipo de constancia: factura o recibo' })
  tipo_constancia: 'FACTURA' | 'RECIBO';

  /** Obligatorio cuando la constancia es FACTURA */
  @IsOptional()
  @IsString()
  @MaxLength(40)
  factura_numero?: string;

  /** Con RECIBO: el número del recibo que dio el proveedor. Si no lo trae, la empresa genera uno para que lo lleve impreso */
  @IsOptional()
  @IsString()
  @MaxLength(40)
  recibo_numero?: string;

  /** Solo para el recibo generado: lo que va en "Por concepto de" (si no se escribe, se usa el detalle del gasto) */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  recibo_concepto?: string;

  /** Solo para el recibo generado: forma de pago (se pueden combinar efectivo, cheque y banco; deben sumar el monto) */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  pago_efectivo?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  pago_cheque?: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  pago_cheque_nro?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  pago_banco?: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  pago_banco_nombre?: string;

  /** Id de la fila de `caja_aprobador` (quién de los designados aprobó). Obligatorio si el monto supera el límite */
  @IsOptional()
  @IsInt()
  aprobador_id?: number;
}

export class AnularGastoDto {
  @IsString()
  @IsNotEmpty({ message: 'Escribe el motivo de la anulación' })
  @MaxLength(300)
  motivo: string;
}

/** Reposición mensual (Caja) */
export class CrearReposicionDto {
  @IsInt({ message: 'Elige la caja' })
  caja_id: number;

  @Matches(PERIODO, { message: MSG_PERIODO })
  periodo: string;

  /** Si no se envía, se repone la suma de los gastos pendientes */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01, { message: 'El monto debe ser mayor a cero' })
  monto?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  nota?: string;
}

/** Gestión: cajas, aprobadores y tipos de gasto */
export class CajaDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80)
  nombre: string;

  @IsInt({ message: 'Elige el lugar' })
  lugar_id: number;

  @IsInt({ message: 'Elige el responsable' })
  responsable_id: number;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El fondo no es válido' })
  @Min(0, { message: 'El fondo no puede ser negativo' })
  fondo: number;
}

export class ActualizarCajaDto extends CajaDto {
  @IsBoolean()
  activa: boolean;
}

export class AprobadorDto {
  @IsInt({ message: 'Elige a la persona' })
  personal_id: number;
}

export class ActivoDto {
  @IsBoolean()
  activo: boolean;
}

export class TipoGastoDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80)
  nombre: string;

  @IsBoolean()
  pide_origen_destino: boolean;

  @IsOptional()
  @IsInt()
  orden?: number;
}

export class ActualizarTipoGastoDto extends TipoGastoDto {
  @IsBoolean()
  activo: boolean;
}

export class MontoAprobacionDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'El monto no puede ser negativo' })
  valor: number;
}
