import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from '@/modules/auth/services/auth.service';
import { UserRecord, UserRepository } from '@/modules/auth/repositories/user.repository';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';

const CLAVE = 'Clave-de-prueba-1';

const usuario = (extra: Partial<UserRecord> = {}): UserRecord => ({
  id: 7,
  nombre: 'Persona de Prueba',
  email: 'prueba@ejemplo.test',
  usuario: 'prueba',
  password: bcrypt.hashSync(CLAVE, 4),
  rol: 'Operador',
  created_at: new Date('2026-01-01T00:00:00Z'),
  ...extra,
});

const armar = (encontrado: UserRecord | null, bloquea = false) => {
  const llamadas = { fallos: 0, limpiezas: 0 };
  const repo = {
    findByLogin: async () => encontrado,
    registrarFallo: async () => {
      llamadas.fallos++;
      return bloquea;
    },
    limpiarFallos: async () => {
      llamadas.limpiezas++;
    },
  } as unknown as UserRepository;
  const jwt = { sign: () => 'token-de-prueba' } as unknown as JwtService;
  const permisos = { clavesDeUsuario: async () => ['activos'] } as unknown as PermisosService;
  return { servicio: new AuthService(repo, jwt, permisos), llamadas };
};

test('login con usuario inexistente responde credenciales inválidas', async () => {
  const { servicio } = armar(null);
  await assert.rejects(servicio.login({ identificador: 'nadie', password: CLAVE }), UnauthorizedException);
});

test('login con clave incorrecta registra el fallo', async () => {
  const { servicio, llamadas } = armar(usuario());
  await assert.rejects(servicio.login({ identificador: 'prueba', password: 'otra' }), /Credenciales inválidas/);
  assert.equal(llamadas.fallos, 1);
  assert.equal(llamadas.limpiezas, 0);
});

test('login avisa del bloqueo al llegar al límite de intentos', async () => {
  const { servicio } = armar(usuario(), true);
  await assert.rejects(servicio.login({ identificador: 'prueba', password: 'otra' }), /bloqueado/);
});

test('login rechaza una cuenta bloqueada aunque la clave sea correcta', async () => {
  const { servicio, llamadas } = armar(usuario({ bloqueado_hasta: new Date(Date.now() + 10 * 60000) }));
  await assert.rejects(servicio.login({ identificador: 'prueba', password: CLAVE }), /bloqueado/);
  assert.equal(llamadas.limpiezas, 0);
});

test('login correcto devuelve token y permisos sin exponer la clave', async () => {
  const { servicio, llamadas } = armar(usuario());
  const r = await servicio.login({ identificador: 'prueba', password: CLAVE });
  assert.equal(r.token, 'token-de-prueba');
  assert.deepEqual(r.user.permisos, ['activos']);
  assert.equal(llamadas.limpiezas, 1);
  assert.equal('password' in r.user, false);
});
