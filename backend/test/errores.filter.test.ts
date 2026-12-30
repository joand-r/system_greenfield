import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { FiltroErrores, rutaSinConsulta } from '../src/common/filtros/errores.filter';

const crearAnfitrion = (peticion: object) =>
  ({
    switchToHttp: () => ({
      getRequest: () => peticion,
      getResponse: () => ({}),
    }),
    getArgByIndex: () => ({}),
  }) as never;

const crearFiltro = (enviado: { estado?: number; cuerpo?: unknown }) => {
  const adaptador = {
    isHeadersSent: () => false,
    reply: (_res: unknown, cuerpo: unknown, estado: number) => {
      enviado.estado = estado;
      enviado.cuerpo = cuerpo;
    },
    end: () => undefined,
  };
  return new FiltroErrores(adaptador as never);
};

const capturarLogs = () => {
  const lineas: string[] = [];
  const original = Logger.prototype.error;
  Logger.prototype.error = function (mensaje: unknown) {
    lineas.push(String(mensaje));
  };
  return { lineas, restaurar: () => (Logger.prototype.error = original) };
};

test('rutaSinConsulta quita la query string', () => {
  assert.equal(rutaSinConsulta('/api/activos?token=abc&q=1'), '/api/activos');
  assert.equal(rutaSinConsulta(undefined), '');
});

test('un error inesperado se registra con ruta y usuario, y responde 500 genérico', () => {
  const enviado: { estado?: number; cuerpo?: unknown } = {};
  const logs = capturarLogs();
  try {
    crearFiltro(enviado).catch(
      new Error('falla interna'),
      crearAnfitrion({ method: 'GET', originalUrl: '/api/activos?token=secreto', user: { id: 7 } }),
    );
  } finally {
    logs.restaurar();
  }
  assert.equal(enviado.estado, 500);
  assert.deepEqual(enviado.cuerpo, { statusCode: 500, message: 'Internal server error' });
  const linea = logs.lineas.find((l) => l.startsWith('500 en'));
  assert.match(linea ?? '', /500 en GET \/api\/activos \(usuario 7\)/);
  assert.ok(logs.lineas.every((l) => !l.includes('secreto')));
});

test('un 500 lanzado como HttpException también se registra', () => {
  const enviado: { estado?: number; cuerpo?: unknown } = {};
  const logs = capturarLogs();
  try {
    crearFiltro(enviado).catch(
      new InternalServerErrorException('boom'),
      crearAnfitrion({ method: 'POST', url: '/api/x' }),
    );
  } finally {
    logs.restaurar();
  }
  assert.equal(enviado.estado, 500);
  assert.match(logs.lineas.find((l) => l.startsWith('500 en')) ?? '', /POST \/api\/x \(usuario sin sesión\)/);
});

test('un error del cliente (400) responde igual que antes y no llena el registro', () => {
  const enviado: { estado?: number; cuerpo?: unknown } = {};
  const logs = capturarLogs();
  try {
    crearFiltro(enviado).catch(
      new BadRequestException('dato inválido'),
      crearAnfitrion({ method: 'POST', url: '/api/x' }),
    );
  } finally {
    logs.restaurar();
  }
  assert.equal(enviado.estado, 400);
  assert.equal(logs.lineas.length, 0);
});
