import { test, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import type { NextFunction, Request, Response } from 'express';
import { cabecerasSeguridad } from '@/common/middleware/cabeceras-seguridad.middleware';
import { sesionRevocada } from '@/modules/auth/sesion';
import { formatoImagen } from '@/modules/upload/services/formatos';
import { debeVerificarCertificado } from '@/config/base-datos.config';
import { entorno } from '@/config/entorno.config';

const aplicar = (produccion: boolean) => {
  const puestas: Record<string, string> = {};
  const res = { setHeader: (k: string, v: string) => (puestas[k] = v) } as unknown as Response;
  let siguio = false;
  cabecerasSeguridad({ produccion })({} as Request, res, (() => (siguio = true)) as NextFunction);
  return { puestas, siguio };
};

test('las cabeceras de seguridad se ponen siempre y HSTS solo en producción', () => {
  const dev = aplicar(false);
  assert.equal(dev.siguio, true);
  assert.equal(dev.puestas['X-Content-Type-Options'], 'nosniff');
  assert.equal(dev.puestas['X-Frame-Options'], 'DENY');
  assert.equal(dev.puestas['Cache-Control'], 'no-store');
  assert.equal(dev.puestas['Strict-Transport-Security'], undefined);
  assert.match(aplicar(true).puestas['Strict-Transport-Security'], /max-age=\d+/);
});

test('sesionRevocada compara el momento de emisión con la fecha de corte', () => {
  const corte = new Date('2026-12-28T12:00:00Z');
  const seg = Math.floor(corte.getTime() / 1000);
  assert.equal(sesionRevocada(seg - 60, corte), true);
  assert.equal(sesionRevocada(seg, corte), false);
  assert.equal(sesionRevocada(seg + 60, corte), false);
  assert.equal(sesionRevocada(undefined, corte), true);
  assert.equal(sesionRevocada(1, null), false);
  assert.equal(sesionRevocada(1, undefined), false);
});

const base64 = (bytes: number[]) =>
  Buffer.from([...bytes, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).toString('base64');

test('formatoImagen acepta imágenes reales en data URI', () => {
  assert.equal(formatoImagen(`data:image/jpeg;base64,${base64([0xff, 0xd8, 0xff, 0xe0])}`), 'jpg');
  assert.equal(formatoImagen(`data:image/png;base64,${base64([0x89, 0x50, 0x4e, 0x47])}`), 'png');
  assert.equal(formatoImagen(`data:image/gif;base64,${base64([0x47, 0x49, 0x46, 0x38])}`), 'gif');
  const riff = [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];
  assert.equal(formatoImagen(`data:image/webp;base64,${base64(riff)}`), 'webp');
});

test('formatoImagen rechaza rutas, URLs, tipos falsos y otros formatos', () => {
  assert.equal(formatoImagen('/etc/passwd'), null);
  assert.equal(formatoImagen('C:\\Windows\\win.ini'), null);
  assert.equal(formatoImagen('https://ejemplo.test/foto.jpg'), null);
  assert.equal(formatoImagen('file:///etc/passwd'), null);
  assert.equal(formatoImagen('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), null);
  assert.equal(formatoImagen(`data:image/png;base64,${base64([0xff, 0xd8, 0xff, 0xe0])}`), null);
  assert.equal(formatoImagen(undefined), null);
  assert.equal(formatoImagen(42), null);
});

const CLAVES = ['DB_SSL_VERIFICAR', 'TRUST_PROXY', 'LIMITE_PETICIONES_DESACTIVADO'];
const original = Object.fromEntries(CLAVES.map((c) => [c, process.env[c]]));
afterEach(() => {
  for (const c of CLAVES) {
    if (original[c] === undefined) delete process.env[c];
    else process.env[c] = original[c];
  }
});

test('el certificado de la base se verifica en Neon y se puede forzar por entorno', () => {
  delete process.env.DB_SSL_VERIFICAR;
  assert.equal(
    debeVerificarCertificado('postgresql://u:p@ep-abc-pooler.us-east-2.aws.neon.tech/db', 'localhost'),
    true,
  );
  assert.equal(debeVerificarCertificado('postgresql://u:p@db.otro-proveedor.test:5432/db', 'localhost'), false);
  assert.equal(debeVerificarCertificado(undefined, 'ep-abc.neon.tech'), true);
  process.env.DB_SSL_VERIFICAR = 'false';
  assert.equal(debeVerificarCertificado('postgresql://u:p@ep-abc.neon.tech/db', 'localhost'), false);
  process.env.DB_SSL_VERIFICAR = 'true';
  assert.equal(debeVerificarCertificado('postgresql://u:p@db.otro-proveedor.test/db', 'localhost'), true);
});

test('proxy y límites se leen del entorno con valores seguros por defecto', () => {
  delete process.env.TRUST_PROXY;
  delete process.env.LIMITE_PETICIONES_DESACTIVADO;
  assert.equal(entorno.saltosProxy, 1);
  assert.equal(entorno.limitesActivos, true);
  process.env.TRUST_PROXY = '2';
  assert.equal(entorno.saltosProxy, 2);
  process.env.TRUST_PROXY = 'abc';
  assert.equal(entorno.saltosProxy, 1);
  process.env.LIMITE_PETICIONES_DESACTIVADO = 'true';
  assert.equal(entorno.limitesActivos, false);
});
