import { test, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { entorno } from '@/config/entorno.config';

const CLAVES = [
  'NODE_ENV',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'PORT',
  'FRONTEND_URL',
  'VAPID_PUBLIC_KEY',
  'VAPID_PRIVATE_KEY',
  'VAPID_SUBJECT',
];
const original = Object.fromEntries(CLAVES.map((c) => [c, process.env[c]]));

afterEach(() => {
  for (const c of CLAVES) {
    if (original[c] === undefined) delete process.env[c];
    else process.env[c] = original[c];
  }
});

test('en producción exige JWT_SECRET', () => {
  process.env.NODE_ENV = 'production';
  delete process.env.JWT_SECRET;
  assert.throws(() => entorno.jwtSecret, /JWT_SECRET/);
  process.env.JWT_SECRET = 'secreto-de-prueba';
  assert.equal(entorno.jwtSecret, 'secreto-de-prueba');
});

test('en desarrollo usa un secreto por defecto', () => {
  process.env.NODE_ENV = 'development';
  delete process.env.JWT_SECRET;
  assert.ok(entorno.jwtSecret.length > 0);
});

test('valores por defecto de puerto, frontend y expiración', () => {
  delete process.env.PORT;
  delete process.env.FRONTEND_URL;
  delete process.env.JWT_EXPIRES_IN;
  assert.equal(entorno.puerto, 3000);
  assert.equal(entorno.frontendUrl, 'http://localhost:5173');
  assert.equal(entorno.jwtExpiracion, '30d');
});

test('lee puerto y frontend desde el entorno', () => {
  process.env.PORT = '4100';
  process.env.FRONTEND_URL = 'https://app.ejemplo.test';
  assert.equal(entorno.puerto, 4100);
  assert.equal(entorno.frontendUrl, 'https://app.ejemplo.test');
});

test('VAPID: claves opcionales y contacto por defecto', () => {
  delete process.env.VAPID_PUBLIC_KEY;
  delete process.env.VAPID_PRIVATE_KEY;
  delete process.env.VAPID_SUBJECT;
  assert.equal(entorno.vapid.clavePublica, undefined);
  assert.equal(entorno.vapid.clavePrivada, undefined);
  assert.match(entorno.vapid.contacto, /^mailto:/);
  process.env.VAPID_SUBJECT = 'mailto:soporte@ejemplo.test';
  assert.equal(entorno.vapid.contacto, 'mailto:soporte@ejemplo.test');
});
