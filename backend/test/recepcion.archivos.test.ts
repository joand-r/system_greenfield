import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { CARPETA_DOCUMENTOS, leerReferencia, referenciaPrivada } from '@/modules/recepcion/domain/archivos';
import { formatoPrivado } from '@/modules/upload/services/formatos';

const b64 = (bytes: number[]) => Buffer.from(bytes).toString('base64');

test('acepta una referencia privada de la carpeta de documentos', () => {
  const id = `${CARPETA_DOCUMENTOS}/abc_123-X`;
  assert.deepEqual(leerReferencia(referenciaPrivada(id, 'pdf'), 'nube'), {
    privado: true,
    publicId: id,
    formato: 'pdf',
  });
});

test('rechaza referencias privadas de otra carpeta o con rutas raras', () => {
  assert.equal(leerReferencia('privado://greenfield/recepcion/personal/abc.pdf', 'nube'), null);
  assert.equal(leerReferencia(`privado://${CARPETA_DOCUMENTOS}/../x.pdf`, 'nube'), null);
  assert.equal(leerReferencia(`privado://${CARPETA_DOCUMENTOS}/abc.exe`, 'nube'), null);
});

test('acepta enlaces públicos viejos solo de la propia nube', () => {
  assert.deepEqual(leerReferencia('https://res.cloudinary.com/nube/image/upload/v1/a/b.pdf', 'nube'), {
    privado: false,
    formato: 'pdf',
  });
  assert.equal(leerReferencia('https://res.cloudinary.com/nube/image/upload/v1/a/b.jpg', 'nube')?.formato, null);
  assert.equal(leerReferencia('https://res.cloudinary.com/otra/image/upload/v1/a/b.jpg', 'nube'), null);
  assert.equal(leerReferencia('https://res.cloudinary.com/nube/x', undefined), null);
  assert.equal(leerReferencia('http://res.cloudinary.com/nube/x', 'nube'), null);
  assert.equal(leerReferencia(42, 'nube'), null);
});

test('formatoPrivado reconoce PDF, JPG y PNG por su contenido', () => {
  assert.equal(formatoPrivado(`data:application/pdf;base64,${b64([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])}`), 'pdf');
  assert.equal(formatoPrivado(`data:image/jpeg;base64,${b64([0xff, 0xd8, 0xff, 0xe0, 0, 0])}`), 'jpg');
  assert.equal(formatoPrivado(`data:image/png;base64,${b64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])}`), 'png');
});

test('formatoPrivado rechaza archivos disfrazados o de otro tipo', () => {
  assert.equal(formatoPrivado(`data:application/pdf;base64,${b64([0x4d, 0x5a, 0x90, 0, 0, 0])}`), null);
  assert.equal(formatoPrivado(`data:image/gif;base64,${b64([0x47, 0x49, 0x46, 0x38])}`), null);
  assert.equal(formatoPrivado(null), null);
});
