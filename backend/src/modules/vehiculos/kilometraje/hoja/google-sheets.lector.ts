import { Injectable } from '@nestjs/common';
import { createSign } from 'node:crypto';
import { entorno } from '@/config';
import { COLUMNAS_HOJA, convertirFilasConDiagnostico, type DiagnosticoHoja, type FilaHoja } from '../domain/hoja';
import { limpiarCorreo, normalizarClavePrivada } from './clave-privada';

const ALCANCE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_HOJAS = 'https://sheets.googleapis.com/v4/spreadsheets';

type Peticion = (url: string, init?: RequestInit) => Promise<Response>;

interface Credenciales {
  hojaId: string;
  pestana: string;
  email: string;
  clave: string;
}

const base64Url = (v: Buffer | string) => Buffer.from(v).toString('base64url');

export const letraDeColumna = (indice: number): string => {
  let n = indice + 1;
  let letra = '';
  while (n > 0) {
    const resto = (n - 1) % 26;
    letra = String.fromCharCode(65 + resto) + letra;
    n = Math.floor((n - 1) / 26);
  }
  return letra;
};

@Injectable()
export class GoogleSheetsLector {
  private peticion: Peticion = (url, init) => fetch(url, init);

  usarPeticion(peticion: Peticion) {
    this.peticion = peticion;
  }

  get configurada(): boolean {
    return entorno.hojaKilometraje.configurada;
  }

  async leer(credenciales?: Credenciales): Promise<FilaHoja[]> {
    return (await this.leerConDiagnostico(credenciales)).filas;
  }

  async leerConDiagnostico(credenciales?: Credenciales): Promise<{ filas: FilaHoja[]; diagnostico: DiagnosticoHoja }> {
    const c = credenciales ?? this.credenciales();
    const token = await this.token(c);
    const encabezados = await this.pedir<{ values?: unknown[][] }>(
      `${URL_HOJAS}/${c.hojaId}/values/${encodeURIComponent(`'${c.pestana}'!1:1`)}?valueRenderOption=UNFORMATTED_VALUE`,
      token,
    );
    const nombres = (encabezados.values?.[0] ?? []).map((v) => String(v).trim().toUpperCase());
    const rangos = COLUMNAS_HOJA.map((nombre) => {
      const i = nombres.indexOf(nombre);
      if (i < 0) throw new Error(`La hoja "${c.pestana}" no tiene la columna ${nombre}`);
      const letra = letraDeColumna(i);
      return `ranges=${encodeURIComponent(`'${c.pestana}'!${letra}2:${letra}`)}`;
    });
    const datos = await this.pedir<{ valueRanges?: { values?: unknown[][] }[] }>(
      `${URL_HOJAS}/${c.hojaId}/values:batchGet?${rangos.join('&')}&majorDimension=COLUMNS&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`,
      token,
    );
    const columnas = Object.fromEntries(
      COLUMNAS_HOJA.map((nombre, i) => [nombre, datos.valueRanges?.[i]?.values?.[0] ?? []]),
    ) as Record<(typeof COLUMNAS_HOJA)[number], unknown[]>;
    return convertirFilasConDiagnostico(columnas);
  }

  private credenciales(): Credenciales {
    const h = entorno.hojaKilometraje;
    if (!h.configurada) throw new Error('La hoja de kilometraje no está configurada en el servidor');
    return {
      hojaId: h.hojaId as string,
      pestana: h.pestana,
      email: limpiarCorreo(h.cuentaEmail as string),
      clave: normalizarClavePrivada(h.cuentaClave as string),
    };
  }

  private async token(c: Credenciales): Promise<string> {
    const ahora = Math.floor(Date.now() / 1000);
    const cabecera = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const cuerpo = base64Url(
      JSON.stringify({ iss: c.email, scope: ALCANCE, aud: URL_TOKEN, iat: ahora, exp: ahora + 3600 }),
    );
    const firma = createSign('RSA-SHA256').update(`${cabecera}.${cuerpo}`).sign(c.clave);
    const r = await this.peticion(URL_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${cabecera}.${cuerpo}.${base64Url(firma)}`,
      }),
    });
    const j = (await r.json()) as { access_token?: string; error_description?: string; error?: string };
    if (!r.ok || !j.access_token)
      throw new Error(`Google no dio acceso: ${j.error_description ?? j.error ?? r.status}`);
    return j.access_token;
  }

  private async pedir<T>(url: string, token: string): Promise<T> {
    const r = await this.peticion(url, { headers: { Authorization: `Bearer ${token}` } });
    const j = (await r.json()) as T & { error?: { message?: string } };
    if (!r.ok) throw new Error(`Google Sheets respondió ${r.status}: ${j.error?.message ?? 'sin detalle'}`);
    return j;
  }
}
