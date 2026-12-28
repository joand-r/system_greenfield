import 'reflect-metadata';
import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app.module';

test('el contenedor de Nest arma todos los módulos sin base de datos', async () => {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  assert.ok(app);
  await app.close();
});
