import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { camposActivo } from '@/modules/activos/activos/repositories/activo.campos';

test('camposActivo antepone la tabla a cada columna', () => {
  const columnas = camposActivo('a').split(', ');
  assert.equal(columnas.length, 16);
  assert.ok(columnas.every((c) => c.startsWith('a.')));
});

test('camposActivo conserva los nombres históricos de la API', () => {
  const sql = camposActivo('activo');
  assert.match(sql, /activo\.fecha_adquisicion AS fecha_adquision/);
  assert.match(sql, /activo\.costo_adquisicion AS costo_adquision/);
});
