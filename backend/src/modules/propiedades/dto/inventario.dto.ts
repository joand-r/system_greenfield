export interface GuardarDepositoDto {
  nombre?: unknown;
  tipoId?: unknown;
  capacidadL?: unknown;
  responsableId?: unknown;
  activo?: unknown;
  id?: unknown;
  propiedadId?: unknown;
}

export interface GuardarItemDto {
  nombre?: unknown;
  clase?: unknown;
  categoriaId?: unknown;
  unidadId?: unknown;
  stockMinimo?: unknown;
  depositoHabitualId?: unknown;
  ubicacion?: unknown;
  descripcion?: unknown;
  fotoUrl?: unknown;
  activo?: unknown;
  id?: unknown;
  envase?: { unidadCompraId?: unknown; contenido?: unknown; seguirEnvases?: unknown } | null;
  compat?: { claseIds?: unknown[]; equipoIds?: unknown[] } | null;
}

export interface RegistrarEntradaDto {
  depositoId?: unknown;
  items?: unknown;
  condicion?: unknown;
  vence?: unknown;
  proveedorId?: unknown;
  fecha?: unknown;
  nroDocumento?: unknown;
  pagada?: unknown;
}

export interface CrearSalidaDto {
  depositoId?: unknown;
  items?: unknown;
  equipoId?: unknown;
  destino?: unknown;
  nota?: unknown;
  responsableId?: unknown;
  entregadoA?: unknown;
  personaId?: unknown;
  fecha?: unknown;
  loteId?: unknown;
  labor?: unknown;
}

export type RegistrarSalidaDto = CrearSalidaDto;

export interface AnularSalidaDto {
  motivo?: unknown;
}

export interface DevolverItemDto {
  itemId?: unknown;
  cantidad?: unknown;
}

export interface RegistrarTraspasoDto {
  origenId?: unknown;
  destinoId?: unknown;
  items?: unknown;
  fecha?: unknown;
  nota?: unknown;
}

export interface RegistrarAjusteDto {
  depositoId?: unknown;
  itemId?: unknown;
  cantidad?: unknown;
  motivoId?: unknown;
  fecha?: unknown;
  nota?: unknown;
}

export interface RegistrarIncidenteDto {
  itemId?: unknown;
  depositoId?: unknown;
  tipo?: unknown;
  descripcion?: unknown;
  cantidad?: unknown;
  fecha?: unknown;
  costo?: unknown;
}

export interface AbrirConteoDto {
  depositoId?: unknown;
}

export interface AnotarConteoDto {
  contado?: unknown;
  itemId?: unknown;
}
