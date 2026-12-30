import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { BadRequestException } from '@nestjs/common';
import { ControlVehicularService } from '@/modules/vehiculos/control-vehicular/services/control-vehicular.service';

const crear = () => {
  const recibidos: Record<string, unknown>[] = [];
  const repo = {
    listarActividades: async (filtros: Record<string, unknown>) => {
      recibidos.push(filtros);
      return [];
    },
  };
  return { servicio: new ControlVehicularService(repo as never, {} as never), recibidos };
};

test('el rango de fechas llega al repositorio para filtrar en la base', async () => {
  const { servicio, recibidos } = crear();
  await servicio.listarActividades({ desde: '2026-12-01', hasta: '2026-12-31', limite: '5000' });
  assert.equal(recibidos[0].desde, '2026-12-01');
  assert.equal(recibidos[0].hasta, '2026-12-31');
  assert.equal(recibidos[0].limite, 5000);
});

test('sin fechas no se filtra por período', async () => {
  const { servicio, recibidos } = crear();
  await servicio.listarActividades({});
  assert.equal(recibidos[0].desde, undefined);
  assert.equal(recibidos[0].hasta, undefined);
});

test('una fecha mal escrita se rechaza antes de llegar a la base', () => {
  const { servicio, recibidos } = crear();
  for (const mala of ['ayer', '2026-1-5', "2026-12-01' OR 1=1", '01/12/2026']) {
    assert.throws(() => servicio.listarActividades({ desde: mala }), BadRequestException);
    assert.throws(() => servicio.listarActividades({ hasta: mala }), BadRequestException);
  }
  assert.equal(recibidos.length, 0);
});
