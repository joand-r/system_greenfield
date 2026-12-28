export interface RespuestaApi {
  data?: unknown;
}

interface Envoltura {
  data?: unknown;
}

export const dato = <T>(r: RespuestaApi): T => {
  const cuerpo = r.data as Envoltura | null | undefined;
  return (cuerpo?.data !== undefined ? cuerpo.data : r.data) as T;
};

export const datoNoNulo = <T>(r: RespuestaApi): T => {
  const cuerpo = r.data as Envoltura | null | undefined;
  return (cuerpo?.data ?? r.data) as T;
};
