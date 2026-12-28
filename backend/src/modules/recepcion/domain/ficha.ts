import { fecha, hoyBolivia, mal, texto } from '../../propiedades/domain/validadores';

export interface DatosFicha {
  fechaNacimiento: string | null;
  celularPersonal: string | null;
  celularCorporativo: string | null;
  emergenciaNombre: string | null;
  emergenciaTelefono: string | null;
  carnetVence: string | null;
  licenciaVence: string | null;
}

export const validarFicha = (d: Record<string, unknown> | null | undefined): DatosFicha => {
  const nacimiento = fecha(d?.fechaNacimiento, 'La fecha de nacimiento', true);
  if (nacimiento && (nacimiento > hoyBolivia() || nacimiento < '1930-01-01'))
    mal('La fecha de nacimiento no es válida');
  const v: DatosFicha = {
    fechaNacimiento: nacimiento,
    celularPersonal: texto(d?.celularPersonal, 'El celular personal', { max: 30 }),
    celularCorporativo: texto(d?.celularCorporativo, 'El celular corporativo', { max: 30 }),
    emergenciaNombre: texto(d?.emergenciaNombre, 'El contacto de emergencia', { max: 120 }),
    emergenciaTelefono: texto(d?.emergenciaTelefono, 'El teléfono de emergencia', { max: 30 }),
    carnetVence: fecha(d?.carnetVence, 'El vencimiento del carnet', true),
    licenciaVence: fecha(d?.licenciaVence, 'El vencimiento de la licencia', true),
  };
  if (!!v.emergenciaNombre !== !!v.emergenciaTelefono)
    mal('Anota el nombre y el teléfono del contacto de emergencia (los dos, o ninguno)');
  return v;
};

export const COLUMNAS_FICHA = `to_char(p.fecha_nacimiento, 'YYYY-MM-DD') AS "fechaNacimiento", p.celular_personal AS "celularPersonal", p.celular_corporativo AS "celularCorporativo",
  p.emergencia_nombre AS "emergenciaNombre", p.emergencia_telefono AS "emergenciaTelefono", to_char(p.carnet_vence, 'YYYY-MM-DD') AS "carnetVence", to_char(p.licencia_vence, 'YYYY-MM-DD') AS "licenciaVence",
  (p.carnet_pdf_id IS NOT NULL) AS "tieneCarnet", (p.licencia_pdf_id IS NOT NULL) AS "tieneLicencia"`;

export const SET_FICHA = `fecha_nacimiento = $2, celular_personal = $3, celular_corporativo = $4, emergencia_nombre = $5, emergencia_telefono = $6, carnet_vence = $7, licencia_vence = $8`;

export const valoresFicha = (id: number | null, v: DatosFicha) => [
  id,
  v.fechaNacimiento,
  v.celularPersonal,
  v.celularCorporativo,
  v.emergenciaNombre,
  v.emergenciaTelefono,
  v.carnetVence,
  v.licenciaVence,
];
