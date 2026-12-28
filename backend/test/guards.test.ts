import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';

const contexto = (user: unknown): ExecutionContext =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

const reflector = (metadata: unknown) => ({ getAllAndOverride: () => metadata }) as unknown as Reflector;

const permisos = (concedidos: string[]) =>
  ({ tieneAcceso: async (_id: number, clave: string) => concedidos.includes(clave) }) as unknown as PermisosService;

test('ModuloGuard deja pasar una ruta sin módulo exigido', async () => {
  const guard = new ModuloGuard(reflector(undefined), permisos([]));
  assert.equal(await guard.canActivate(contexto(undefined)), true);
});

test('ModuloGuard rechaza si no hay usuario', async () => {
  const guard = new ModuloGuard(reflector('activos'), permisos(['activos']));
  await assert.rejects(guard.canActivate(contexto(undefined)), ForbiddenException);
});

test('ModuloGuard acepta si el usuario tiene alguno de los módulos', async () => {
  const guard = new ModuloGuard(reflector(['telefonia', 'activos']), permisos(['activos']));
  assert.equal(await guard.canActivate(contexto({ id: 1 })), true);
});

test('ModuloGuard rechaza si no tiene ninguno', async () => {
  const guard = new ModuloGuard(reflector(['telefonia']), permisos(['activos']));
  await assert.rejects(guard.canActivate(contexto({ id: 1 })), ForbiddenException);
});

test('RolesGuard deja pasar sin roles exigidos', () => {
  assert.equal(new RolesGuard(reflector(undefined)).canActivate(contexto(undefined)), true);
  assert.equal(new RolesGuard(reflector([])).canActivate(contexto(undefined)), true);
});

test('RolesGuard exige usuario y rol coincidente', () => {
  const guard = new RolesGuard(reflector(['Administrador']));
  assert.throws(() => guard.canActivate(contexto(undefined)), ForbiddenException);
  assert.throws(() => guard.canActivate(contexto({ rol: 'Operador' })), ForbiddenException);
  assert.equal(guard.canActivate(contexto({ rol: 'Administrador' })), true);
});
