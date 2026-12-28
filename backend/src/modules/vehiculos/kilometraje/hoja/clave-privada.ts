import { createPrivateKey } from 'node:crypto';

const PEM = /-----BEGIN ([A-Z ]+)-----([\s\S]*?)-----END \1-----/;

const sinComillas = (t: string): string =>
  t
    .trim()
    .replace(/^(["'`])([\s\S]*)\1$/, '$2')
    .trim();

const desdeJson = (t: string): string => {
  if (!t.startsWith('{')) return t;
  try {
    const clave = (JSON.parse(t) as { private_key?: unknown }).private_key;
    return typeof clave === 'string' ? clave : t;
  } catch {
    return t;
  }
};

const desdeBase64 = (t: string): string => {
  if (t.includes('BEGIN')) return t;
  const texto = Buffer.from(t, 'base64').toString('utf8');
  return texto.includes('BEGIN') ? texto : t;
};

export const normalizarClavePrivada = (bruta: string): string => {
  const texto = desdeBase64(desdeJson(sinComillas(sinComillas(bruta))))
    .replace(/\\r/g, '')
    .replace(/\r/g, '');
  const m = PEM.exec(texto);
  if (!m) throw new Error('GOOGLE_CUENTA_CLAVE no contiene una clave privada (falta -----BEGIN PRIVATE KEY-----)');
  const cuerpo = m[2].replace(/\\n/g, '').replace(/\s+/g, '');
  const lineas = cuerpo.match(/.{1,64}/g) ?? [];
  const pem = `-----BEGIN ${m[1]}-----\n${lineas.join('\n')}\n-----END ${m[1]}-----\n`;
  try {
    createPrivateKey(pem);
  } catch {
    throw new Error(
      'GOOGLE_CUENTA_CLAVE tiene la clave incompleta o con caracteres de más: copia de nuevo el valor de private_key del archivo JSON',
    );
  }
  return pem;
};

export const limpiarCorreo = (bruto: string): string => sinComillas(bruto);
