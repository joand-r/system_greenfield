import { test } from 'node:test';
import { generateKeyPairSync } from 'node:crypto';
import * as assert from 'node:assert/strict';
import {
  aFechaIso,
  aKm,
  evaluarLecturas,
  normalizarPlaca,
  situacionKm,
  type LecturaEntrada,
} from '@/modules/vehiculos/kilometraje/domain/lecturas';
import { convertirFilas, convertirFilasConDiagnostico } from '@/modules/vehiculos/kilometraje/domain/hoja';
import { KilometrajeService } from '@/modules/vehiculos/kilometraje/services/kilometraje.service';
import { GoogleSheetsLector, letraDeColumna } from '@/modules/vehiculos/kilometraje/hoja/google-sheets.lector';
import { normalizarClavePrivada } from '@/modules/vehiculos/kilometraje/hoja/clave-privada';

const lectura = (
  id: number,
  km: number | null,
  fecha: string,
  extra: Partial<LecturaEntrada> = {},
): LecturaEntrada => ({
  id,
  activoId: 1,
  placa: '1111AAA',
  km,
  fecha,
  fuenteId: `REN-${fecha.replace(/-/g, '')}-${String(id).padStart(6, '0')}`,
  revision: null,
  ...extra,
});

test('normaliza la placa: mayúsculas, sin espacios ni guiones', () => {
  assert.equal(normalizarPlaca(' 6499bhr '), '6499BHR');
  assert.equal(normalizarPlaca('6499-BHR'), '6499BHR');
  assert.equal(normalizarPlaca(''), null);
  assert.equal(normalizarPlaca(null), null);
});

test('el km debe ser un entero no negativo', () => {
  assert.equal(aKm(318903), 318903);
  assert.equal(aKm('42.100'), null);
  assert.equal(aKm(9.431), null);
  assert.equal(aKm('  1200 '), 1200);
  assert.equal(aKm(-5), null);
  assert.equal(aKm(''), null);
});

test('convierte fechas de la hoja: número de serie, ISO y día/mes/año', () => {
  assert.equal(aFechaIso(46265), '2026-08-31');
  assert.equal(aFechaIso('2026-09-01T10:00:00'), '2026-09-01');
  assert.equal(aFechaIso('3/9/2026'), '2026-09-03');
  assert.equal(aFechaIso('mañana'), null);
});

test('las lecturas crecientes son válidas', () => {
  const r = evaluarLecturas([
    lectura(1, 1000, '2026-09-01'),
    lectura(2, 1400, '2026-09-02'),
    lectura(3, 1900, '2026-09-04'),
  ]);
  assert.deepEqual(
    r.map((x) => x.estado),
    ['VALIDA', 'VALIDA', 'VALIDA'],
  );
});

test('un km menor al último válido pasa a revisar y no mueve la base', () => {
  const r = evaluarLecturas([
    lectura(1, 1000, '2026-09-01'),
    lectura(2, 100, '2026-09-02'),
    lectura(3, 1300, '2026-09-03'),
  ]);
  assert.deepEqual(
    r.map((x) => [x.estado, x.motivo]),
    [
      ['VALIDA', null],
      ['REVISAR', 'KM_BAJA'],
      ['VALIDA', null],
    ],
  );
});

test('un salto mayor a 1.500 km por día pasa a revisar', () => {
  const r = evaluarLecturas([
    lectura(1, 1000, '2026-09-01'),
    lectura(2, 9000, '2026-09-02'),
    lectura(3, 2200, '2026-09-03'),
  ]);
  assert.deepEqual(
    r.map((x) => [x.estado, x.motivo]),
    [
      ['VALIDA', null],
      ['REVISAR', 'KM_SALTO'],
      ['VALIDA', null],
    ],
  );
});

test('con más días entre lecturas se permite recorrer más', () => {
  const r = evaluarLecturas([lectura(1, 1000, '2026-09-01'), lectura(2, 5000, '2026-09-10')]);
  assert.equal(r[1].estado, 'VALIDA');
});

test('las lecturas se ordenan por fecha aunque lleguen desordenadas', () => {
  const r = evaluarLecturas([lectura(2, 1400, '2026-09-02'), lectura(1, 1000, '2026-09-01')]);
  assert.deepEqual(
    r.map((x) => x.estado),
    ['VALIDA', 'VALIDA'],
  );
});

test('cada vehículo se evalúa por separado', () => {
  const r = evaluarLecturas([
    lectura(1, 50000, '2026-09-01', { activoId: 1 }),
    lectura(2, 100, '2026-09-02', { activoId: 2, placa: '2222BBB' }),
  ]);
  assert.deepEqual(
    r.map((x) => x.estado),
    ['VALIDA', 'VALIDA'],
  );
});

test('sin placa, placa desconocida o km inválido van a revisar', () => {
  const r = evaluarLecturas([
    lectura(1, 1000, '2026-09-01', { placa: null, activoId: null }),
    lectura(2, 1000, '2026-09-01', { activoId: null, placa: '9999ZZZ' }),
    lectura(3, null, '2026-09-01'),
  ]);
  assert.deepEqual(
    r.map((x) => x.motivo),
    ['SIN_PLACA', 'PLACA_DESCONOCIDA', 'KM_INVALIDO'],
  );
});

test('una lectura aprobada es válida y pasa a ser la base; una descartada se ignora', () => {
  const r = evaluarLecturas([
    lectura(1, 1000, '2026-09-01'),
    lectura(2, 400, '2026-09-02', { revision: 'APROBADA' }),
    lectura(3, 700, '2026-09-03', { revision: 'DESCARTADA' }),
    lectura(4, 800, '2026-09-04'),
  ]);
  assert.deepEqual(
    r.map((x) => x.estado),
    ['VALIDA', 'VALIDA', 'DESCARTADA', 'VALIDA'],
  );
});

test('un km alto equivocado no arrastra a las lecturas buenas que le siguen', () => {
  const r = evaluarLecturas([
    lectura(1, 361566, '2026-12-01'),
    lectura(2, 362800, '2026-12-02'),
    lectura(3, 363400, '2026-12-03'),
    lectura(4, 371721, '2026-12-04'),
    lectura(5, 363900, '2026-12-05'),
    lectura(6, 364300, '2026-12-06'),
    lectura(7, 364700, '2026-12-07'),
  ]);
  assert.deepEqual(
    r.map((x) => [x.estado, x.motivo]),
    [
      ['VALIDA', null],
      ['VALIDA', null],
      ['VALIDA', null],
      ['REVISAR', 'KM_SALTO'],
      ['VALIDA', null],
      ['VALIDA', null],
      ['VALIDA', null],
    ],
  );
});

test('un km bajo equivocado al inicio no deja fuera a toda la serie', () => {
  const r = evaluarLecturas([
    lectura(1, 17, '2026-12-01'),
    lectura(2, 361566, '2026-12-02'),
    lectura(3, 361784, '2026-12-03'),
    lectura(4, 362080, '2026-12-04'),
  ]);
  assert.deepEqual(
    r.map((x) => x.estado),
    ['REVISAR', 'VALIDA', 'VALIDA', 'VALIDA'],
  );
});

test('con empate la lectura más nueva es la que va a revisar', () => {
  const r = evaluarLecturas([
    lectura(1, 1000, '2026-09-01'),
    lectura(2, 1400, '2026-09-02'),
    lectura(3, 1200, '2026-09-03'),
  ]);
  assert.deepEqual(
    r.map((x) => [x.estado, x.motivo]),
    [
      ['VALIDA', null],
      ['VALIDA', null],
      ['REVISAR', 'KM_BAJA'],
    ],
  );
});

test('varias lecturas aprobadas a mano se respetan aunque no cuadren', () => {
  const r = evaluarLecturas([
    lectura(1, 50000, '2026-09-01'),
    lectura(2, 100, '2026-09-02', { revision: 'APROBADA' }),
    lectura(3, 150, '2026-09-03'),
    lectura(4, 90000, '2026-09-04', { revision: 'APROBADA' }),
  ]);
  assert.deepEqual(
    r.map((x) => x.estado),
    ['VALIDA', 'VALIDA', 'VALIDA', 'VALIDA'],
  );
});

test('la situación depende de la última lectura válida', () => {
  assert.equal(situacionKm('2026-12-27', '2026-12-28'), 'AL_DIA');
  assert.equal(situacionKm('2026-12-10', '2026-12-28'), 'DESACTUALIZADA');
  assert.equal(situacionKm(null, '2026-12-28'), 'SIN_LECTURAS');
});

test('convierte las columnas de la hoja y descarta filas sin km o repetidas', () => {
  const filas = convertirFilas({
    ID_RENDICION: ['A1', 'A2', 'A2', 'A3', ''],
    FECHA_DOCUMENTO: [46265, '', 46266, 46267, 46268],
    FECHA_REGISTRO: [46265, 46266, 46266, 46267, 46268],
    RESPONSABLE: ['Ana', 'Beto', 'Beto', '', 'Cris'],
    KM: [1000, 2000, 2000, '', 3000],
    PLACA: ['1111-aaa', '', '', '3333CCC', '4444DDD'],
  });
  assert.deepEqual(filas, [
    { fuenteId: 'A1', placa: '1111AAA', km: 1000, fecha: '2026-08-31', responsable: 'Ana' },
    { fuenteId: 'A2', placa: null, km: 2000, fecha: '2026-09-01', responsable: 'Beto' },
  ]);
});

test('convierte el índice de columna en letra', () => {
  assert.equal(letraDeColumna(0), 'A');
  assert.equal(letraDeColumna(25), 'Z');
  assert.equal(letraDeColumna(26), 'AA');
  assert.equal(letraDeColumna(37), 'AL');
});

const respuesta = (cuerpo: unknown, ok = true, status = 200) =>
  ({ ok, status, json: async () => cuerpo }) as unknown as Response;

const clavePrueba = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
}).privateKey;

const credenciales = {
  hojaId: 'hoja-de-prueba',
  pestana: 'MIS RENDICIONES',
  email: 'cuenta@prueba.test',
  clave: clavePrueba,
};

test('lee la hoja por el nombre de sus columnas y no por su posición', async () => {
  const lector = new GoogleSheetsLector();
  const llamadas: string[] = [];
  lector.usarPeticion(async (url, init) => {
    llamadas.push(url);
    if (url.startsWith('https://oauth2.googleapis.com/token')) {
      assert.match(String((init?.body as URLSearchParams).get('assertion')), /^[\w-]+\.[\w-]+\.[\w-]+$/);
      return respuesta({ access_token: 'token-de-prueba' });
    }
    assert.equal((init?.headers as Record<string, string>).Authorization, 'Bearer token-de-prueba');
    if (url.includes('!1%3A1') || url.includes('1:1')) {
      return respuesta({
        values: [['PLACA', 'X', 'ID_RENDICION', 'KM', 'RESPONSABLE', 'FECHA_REGISTRO', 'FECHA_DOCUMENTO']],
      });
    }
    return respuesta({
      valueRanges: [
        { values: [['R1', 'R2']] },
        { values: [[46265, 46266]] },
        { values: [[46265, 46266]] },
        { values: [['Ana', 'Beto']] },
        { values: [[1000, '']] },
        { values: [['1111-AAA', '2222BBB']] },
      ],
    });
  });
  const filas = await lector.leer(credenciales);
  assert.deepEqual(filas, [{ fuenteId: 'R1', placa: '1111AAA', km: 1000, fecha: '2026-08-31', responsable: 'Ana' }]);
  const rangos = llamadas[llamadas.length - 1];
  assert.match(rangos, /MIS%20RENDICIONES/);
  assert.match(rangos, /!C2%3AC/);
});

test('avisa si falta una columna en la hoja', async () => {
  const lector = new GoogleSheetsLector();
  lector.usarPeticion(async (url) =>
    url.startsWith('https://oauth2.googleapis.com/token')
      ? respuesta({ access_token: 't' })
      : respuesta({ values: [['PLACA', 'KM']] }),
  );
  await assert.rejects(() => lector.leer(credenciales), /no tiene la columna ID_RENDICION/);
});

test('un error de Google no deja pasar datos y no revela la clave', async () => {
  const lector = new GoogleSheetsLector();
  lector.usarPeticion(async () => respuesta({ error: 'invalid_grant', error_description: 'Invalid JWT' }, false, 400));
  await assert.rejects(
    () => lector.leer(credenciales),
    (e: Error) => /Invalid JWT/.test(e.message) && !e.message.includes('PRIVATE KEY'),
  );
});

test('la clave privada se acepta en los formatos con que suele llegar desde Render o .env', () => {
  const buena = clavePrueba.trim();
  const unaLinea = buena.replace(/\n/g, '\\n');
  const casos: Record<string, string> = {
    'con saltos reales': buena,
    'con \\n literales': unaLinea,
    'entre comillas dobles': `"${unaLinea}"`,
    'entre comillas simples': `'${buena}'`,
    'con espacios en lugar de saltos': buena.replace(/\n/g, ' '),
    'todo pegado sin saltos': buena.replace(/\n/g, ''),
    'con retorno de carro': buena.replace(/\n/g, '\r\n'),
    'el JSON completo': JSON.stringify({ client_email: 'a@b.c', private_key: clavePrueba }),
    'en base64': Buffer.from(buena).toString('base64'),
  };
  for (const [nombre, valor] of Object.entries(casos)) {
    assert.equal(normalizarClavePrivada(valor).trim(), buena, nombre);
  }
});

test('una clave cortada o ajena da un mensaje claro y no muestra su contenido', () => {
  const cortada = clavePrueba.slice(0, 200);
  assert.throws(
    () => normalizarClavePrivada(cortada),
    (e: Error) => /private_key|BEGIN/.test(e.message),
  );
  const rota = clavePrueba.replace(/\n[^\n]+\n/, '\nAAAA\n');
  assert.throws(
    () => normalizarClavePrivada(rota),
    (e: Error) => /incompleta/.test(e.message) && !e.message.includes('AAAA'),
  );
  assert.throws(() => normalizarClavePrivada('texto cualquiera'), /BEGIN PRIVATE KEY/);
});

test('las fechas se entienden con barras, guiones, puntos y año de dos cifras', () => {
  assert.equal(aFechaIso('28/12/2026 17:30:00'), '2026-12-28');
  assert.equal(aFechaIso('28-12-2026'), '2026-12-28');
  assert.equal(aFechaIso('5.1.2026'), '2026-01-05');
  assert.equal(aFechaIso('05/01/26'), '2026-01-05');
  assert.equal(aFechaIso('2026/01/05'), '2026-01-05');
  assert.equal(aFechaIso('2026-01-05T10:00:00'), '2026-01-05');
  assert.equal(aFechaIso('31/31/2026'), null);
  assert.equal(aFechaIso('lunes 5 de enero'), null);
});

test('el diagnóstico dice qué filas se ignoraron y por qué', () => {
  const col = (v: unknown[]) => v;
  const { filas, diagnostico } = convertirFilasConDiagnostico({
    ID_RENDICION: col(['a', 'b', 'b', '', 'e', 'f']),
    FECHA_DOCUMENTO: col(['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04', 'sin fecha', '2026-01-06']),
    FECHA_REGISTRO: col(['', '', '', '', '', '']),
    RESPONSABLE: col(['x', 'x', 'x', 'x', 'x', 'x']),
    KM: col([100, 200, 300, 400, 500, '']),
    PLACA: col(['1111AAA', '1111AAA', '1111AAA', '1111AAA', '1111AAA', '1111AAA']),
  });
  assert.equal(filas.length, 2);
  assert.deepEqual(
    { ...diagnostico },
    {
      filasEnHoja: 6,
      ultimaFilaConDatos: 7,
      conKm: 5,
      leidas: 2,
      sinId: 1,
      idRepetido: 1,
      sinFecha: 1,
      filasSinFecha: [6],
      ejemplosFecha: ['sin fecha'],
      ultimaFilaLeida: 3,
      eliminadas: 0,
      eliminacionOmitida: 0,
    },
  );
});

const servicioConHoja = (guardadas: number, enHoja: string[], ausentes: number) => {
  const llamadas: string[][] = [];
  const repo = {
    abrirSincronizacion: async () => 1,
    cerrarSincronizacion: async () => undefined,
    vehiculosPorPlaca: async () => [],
    guardarFilas: async () => 0,
    contarLecturas: async () => guardadas,
    contarAusentes: async () => ausentes,
    eliminarAusentes: async (ids: string[]) => {
      llamadas.push(ids);
      return ausentes;
    },
    lecturasParaEvaluar: async () => [],
    estadosActuales: async () => [],
    actualizarEstados: async () => undefined,
  };
  const hoja = {
    configurada: true,
    leerConDiagnostico: async () => ({
      filas: enHoja.map((id) => ({ fuenteId: id, placa: null, km: 1, fecha: '2026-01-01', responsable: null })),
      diagnostico: convertirFilasConDiagnostico({
        ID_RENDICION: [],
        FECHA_DOCUMENTO: [],
        FECHA_REGISTRO: [],
        RESPONSABLE: [],
        KM: [],
        PLACA: [],
      }).diagnostico,
    }),
  };
  return { servicio: new KilometrajeService(repo as never, hoja as never), llamadas };
};

test('las filas que ya no están en la hoja se retiran del sistema', async () => {
  const { servicio, llamadas } = servicioConHoja(10, ['a', 'b', 'c'], 2);
  const r = await servicio.sincronizar('MANUAL');
  assert.equal(r.eliminadas, 2);
  assert.deepEqual(llamadas, [['a', 'b', 'c']]);
});

test('si la hoja llega vacía no se borra nada', async () => {
  const { servicio, llamadas } = servicioConHoja(10, [], 10);
  const r = await servicio.sincronizar('MANUAL');
  assert.equal(r.eliminadas, 0);
  assert.equal(llamadas.length, 0);
});

test('la lectura automática no borra de golpe más de la mitad; la manual sí', async () => {
  const auto = servicioConHoja(100, ['a'], 90);
  const ra = await auto.servicio.sincronizar('AUTO');
  assert.equal(ra.eliminadas, 0);
  assert.equal(ra.diagnostico.eliminacionOmitida, 90);
  assert.equal(auto.llamadas.length, 0);
  const manual = servicioConHoja(100, ['a'], 90);
  const rm = await manual.servicio.sincronizar('MANUAL');
  assert.equal(rm.eliminadas, 90);
  const poca = servicioConHoja(10, ['a'], 9);
  assert.equal((await poca.servicio.sincronizar('AUTO')).eliminadas, 9);
});
