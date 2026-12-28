import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { BadRequestException } from '@nestjs/common';
import { validarFicha } from '@/modules/recepcion/domain/ficha';

test('la ficha vacía deja todo en null', () => {
  const v = validarFicha({});
  assert.deepEqual(Object.values(v), [null, null, null, null, null, null, null]);
});

test('guarda los vencimientos del carnet y de la licencia', () => {
  const v = validarFicha({ carnetVence: '2027-03-15', licenciaVence: '2026-12-01' });
  assert.equal(v.carnetVence, '2027-03-15');
  assert.equal(v.licenciaVence, '2026-12-01');
});

test('rechaza un vencimiento con fecha inválida', () => {
  assert.throws(() => validarFicha({ carnetVence: '15/03/2027' }), BadRequestException);
});

test('el contacto de emergencia lleva nombre y teléfono, o ninguno', () => {
  assert.throws(() => validarFicha({ emergenciaNombre: 'María' }), BadRequestException);
  assert.doesNotThrow(() => validarFicha({ emergenciaNombre: 'María', emergenciaTelefono: '70000000' }));
});
