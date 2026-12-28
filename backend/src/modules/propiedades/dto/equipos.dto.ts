export interface HabilitarEquipoDto {
  activoId?: unknown;
  propiedadId?: unknown;
  codigo?: unknown;
  tipoMedidor?: unknown;
  claseId?: unknown;
  lecturaInicial?: unknown;
  combustibleItemId?: unknown;
  consumoRef?: unknown;
  responsableId?: unknown;
  nroMotor?: unknown;
}

export interface GuardarEquipoDto {
  propiedadId?: unknown;
  codigo?: unknown;
  claseId?: unknown;
  tipoMedidor?: unknown;
  lecturaInicial?: unknown;
  combustibleItemId?: unknown;
  consumoRef?: unknown;
  responsableId?: unknown;
  nroMotor?: unknown;
}

export interface CambiarEstadoEquipoDto {
  estado?: unknown;
}

export interface RegistrarBitacoraDto {
  equipoId?: unknown;
  operadorId?: unknown;
  lecturaInicial?: unknown;
  lecturaFinal?: unknown;
  fecha?: unknown;
  origen?: unknown;
  destino?: unknown;
  loteId?: unknown;
  labor?: unknown;
  nota?: unknown;
}

export interface GuardarTareaDto {
  nombre?: unknown;
  cadaValor?: unknown;
  cadaDias?: unknown;
  ultimaFecha?: unknown;
  ultimaLectura?: unknown;
  id?: unknown;
  activo?: unknown;
  equipoId?: unknown;
}

export interface RegistrarMantenimientoDto {
  equipoId?: unknown;
  descripcion?: unknown;
  tareaIds?: unknown[];
  tipo?: unknown;
  fecha?: unknown;
  insumos?: unknown[];
  depositoId?: unknown;
  tallerId?: unknown;
  lectura?: unknown;
}

export interface RegistrarCargaDto {
  equipoId?: unknown;
  operadorId?: unknown;
  depositoId?: unknown;
  itemId?: unknown;
  litros?: unknown;
  lectura?: unknown;
  fecha?: unknown;
  tanqueLleno?: unknown;
  loteId?: unknown;
  labor?: unknown;
}
