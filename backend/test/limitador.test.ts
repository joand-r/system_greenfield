import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import type { NextFunction, Request, Response } from 'express';
import { crearLimitador } from '@/common/middleware/limitador.middleware';

const peticion = (ip = '10.0.0.1', metodo = 'POST', cuerpo: unknown = {}) =>
  ({ ip, method: metodo, body: cuerpo }) as unknown as Request;

const respuesta = () => {
  const r = { codigo: 200, cabeceras: {} as Record<string, string>, cuerpo: undefined as unknown };
  const res = {
    setHeader: (k: string, v: string) => {
      r.cabeceras[k] = v;
    },
    status: (c: number) => {
      r.codigo = c;
      return res;
    },
    json: (b: unknown) => {
      r.cuerpo = b;
      return res;
    },
  } as unknown as Response;
  return { r, res };
};

const ejecutar = (mw: ReturnType<typeof crearLimitador>, req: Request) => {
  const { r, res } = respuesta();
  let paso = false;
  mw(req, res, (() => {
    paso = true;
  }) as NextFunction);
  return { paso, ...r };
};

test('deja pasar hasta el máximo y luego responde 429 con Retry-After', () => {
  const mw = crearLimitador({ ventanaMs: 1000, maximo: 2, mensaje: 'Demasiadas' });
  assert.equal(ejecutar(mw, peticion()).paso, true);
  assert.equal(ejecutar(mw, peticion()).paso, true);
  const bloqueada = ejecutar(mw, peticion());
  assert.equal(bloqueada.paso, false);
  assert.equal(bloqueada.codigo, 429);
  assert.equal(bloqueada.cabeceras['Retry-After'] !== undefined, true);
  assert.deepEqual(bloqueada.cuerpo, { statusCode: 429, message: 'Demasiadas', error: 'Too Many Requests' });
});

test('cada IP tiene su propio contador', () => {
  const mw = crearLimitador({ ventanaMs: 1000, maximo: 1, mensaje: 'x' });
  assert.equal(ejecutar(mw, peticion('1.1.1.1')).paso, true);
  assert.equal(ejecutar(mw, peticion('2.2.2.2')).paso, true);
  assert.equal(ejecutar(mw, peticion('1.1.1.1')).paso, false);
});

test('la ventana se reinicia al vencer', () => {
  let t = 0;
  const mw = crearLimitador({ ventanaMs: 1000, maximo: 1, mensaje: 'x', ahora: () => t });
  assert.equal(ejecutar(mw, peticion()).paso, true);
  assert.equal(ejecutar(mw, peticion()).paso, false);
  t = 1001;
  assert.equal(ejecutar(mw, peticion()).paso, true);
});

test('solo cuenta los métodos indicados', () => {
  const mw = crearLimitador({ ventanaMs: 1000, maximo: 1, mensaje: 'x', metodos: ['POST'] });
  for (let i = 0; i < 5; i++) assert.equal(ejecutar(mw, peticion('1.1.1.1', 'GET')).paso, true);
  assert.equal(ejecutar(mw, peticion('1.1.1.1', 'POST')).paso, true);
  assert.equal(ejecutar(mw, peticion('1.1.1.1', 'POST')).paso, false);
});

test('la clave personalizada separa cuentas detrás de la misma IP', () => {
  const mw = crearLimitador({
    ventanaMs: 1000,
    maximo: 1,
    mensaje: 'x',
    clave: (req) => `${req.ip}|${(req.body as { u: string }).u}`,
  });
  assert.equal(ejecutar(mw, peticion('1.1.1.1', 'POST', { u: 'ana' })).paso, true);
  assert.equal(ejecutar(mw, peticion('1.1.1.1', 'POST', { u: 'luis' })).paso, true);
  assert.equal(ejecutar(mw, peticion('1.1.1.1', 'POST', { u: 'ana' })).paso, false);
});
