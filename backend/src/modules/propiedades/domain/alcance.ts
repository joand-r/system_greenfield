export interface Alcance {
  userId: number;
  personalId: number | null;
  veTodas: boolean;
  verCostos: boolean;
  aprueba: boolean;
  lugarIds: number[];
}
