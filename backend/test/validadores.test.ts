import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { BadRequestException } from '@nestjs/common';
import { arreglo, decimal, entero, fecha, lineas, mal, texto } from '@/modules/propiedades/domain/validadores';
import { comoErrorPg } from '@/common/tipos/errores';

test('entero acepta enteros positivos y respeta opcional', () => {
  assert.equal(entero('7', 'El ítem'), 7);
  assert.equal(entero(null, 'El ítem', true), null);
  assert.throws(() => entero(undefined, 'El ítem'), BadRequestException);
  assert.throws(() => entero(-1, 'El ítem'), BadRequestException);
  assert.throws(() => entero(1.5, 'El ítem'), BadRequestException);
});

test('decimal redondea a 3 decimales y valida límites', () => {
  assert.equal(decimal('1.23456', 'La cantidad'), 1.235);
  assert.equal(decimal('', 'La cantidad', { opcional: true }), null);
  assert.throws(() => decimal(0, 'La cantidad', { mayorQueCero: true }), BadRequestException);
  assert.throws(() => decimal(-1, 'El saldo', { min: 0 }), BadRequestException);
});

test('texto recorta, limita y exige cuando corresponde', () => {
  assert.equal(texto('  hola  ', 'El nombre'), 'hola');
  assert.equal(texto('   ', 'El nombre'), null);
  assert.throws(() => texto('', 'El nombre', { requerido: true }), BadRequestException);
  assert.throws(() => texto('x'.repeat(201), 'El nombre'), BadRequestException);
});

test('fecha valida el calendario', () => {
  assert.equal(fecha('2026-02-28', 'La fecha'), '2026-02-28');
  assert.equal(fecha(undefined, 'La fecha', true), null);
  assert.throws(() => fecha('2026-02-30', 'La fecha'), BadRequestException);
  assert.throws(() => fecha('hoy', 'La fecha'), BadRequestException);
});

test('arreglo y lineas rechazan listas vacías y repetidos', () => {
  assert.equal(arreglo([1], 'la lista').length, 1);
  assert.throws(() => arreglo([], 'la lista'), BadRequestException);
  assert.deepEqual(lineas([{ itemId: 3, cantidad: 2 }]), [{ itemId: 3, cantidad: 2 }]);
  assert.throws(() => lineas([{ itemId: 3, cantidad: 1 }, { itemId: 3, cantidad: 2 }]), BadRequestException);
  assert.throws(() => lineas([{ itemId: 3, cantidad: 0 }]), BadRequestException);
});

test('mal lanza BadRequestException con el mensaje', () => {
  assert.throws(() => mal('Falta algo'), (e: unknown) => e instanceof BadRequestException && e.message === 'Falta algo');
});

test('comoErrorPg devuelve el mismo objeto', () => {
  const e = { code: '23505', message: 'duplicado' };
  assert.equal(comoErrorPg(e), e);
});
