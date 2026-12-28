export interface GuardarLoteDto {
  codigo?: unknown;
  nombre?: unknown;
  superficieHa?: unknown;
  usoId?: unknown;
  activo?: unknown;
  id?: unknown;
  propiedadId?: unknown;
}

export interface DividirLoteDto {
  loteId?: unknown;
  partes?: { codigo?: unknown; superficieHa?: unknown }[] | null;
}

export interface GuardarCampanaDto {
  nombre?: unknown;
  tipo?: string;
  inicio?: unknown;
  fin?: unknown;
}

export interface GuardarLoteCampanaDto {
  loteId?: unknown;
  campanaId?: unknown;
  cultivoId?: unknown;
  siembra?: unknown;
  cosecha?: unknown;
}
