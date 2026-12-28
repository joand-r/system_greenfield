export interface GuardarItemDto {
  id?: unknown;
  nombre?: unknown;
  categoria?: unknown;
  unidad?: unknown;
  stockMinimo?: unknown;
}

export interface CrearEntradaDto {
  fecha?: unknown;
  lineas?: unknown;
  contactoId?: unknown;
  referencia?: unknown;
  nota?: unknown;
}

export interface CrearSalidaDto {
  fecha?: unknown;
  lineas?: unknown;
  personalId?: unknown;
  motivo?: unknown;
}

export interface AnularMovimientoDto {
  motivo?: unknown;
}
