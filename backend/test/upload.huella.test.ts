import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { v2 as cloudinary } from 'cloudinary';
import { huellaDeArchivo } from '@/modules/upload/services/huella';
import { UploadService } from '@/modules/upload/services/upload.service';
import { CARPETAS_IMAGEN } from '@/config';

const JPG = [0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const imagen = (bytes: number[]) => `data:image/jpeg;base64,${Buffer.from(bytes).toString('base64')}`;
const HEX_64 = /^[0-9a-f]{64}$/;

test('la huella es estable: mismo contenido, misma carpeta y misma clave dan el mismo valor', () => {
  const a = huellaDeArchivo(imagen(JPG), 'greenfield/activos', 'clave');
  const b = huellaDeArchivo(imagen(JPG), 'greenfield/activos', 'clave');
  assert.match(a ?? '', HEX_64);
  assert.equal(a, b);
});

test('la huella cambia con el contenido, la carpeta o la clave', () => {
  const base = huellaDeArchivo(imagen(JPG), 'greenfield/activos', 'clave');
  assert.notEqual(base, huellaDeArchivo(imagen([...JPG, 99]), 'greenfield/activos', 'clave'));
  assert.notEqual(base, huellaDeArchivo(imagen(JPG), 'greenfield/trials/centers', 'clave'));
  assert.notEqual(base, huellaDeArchivo(imagen(JPG), 'greenfield/activos', 'otra'));
});

test('la huella depende de los bytes, no de saltos de línea ni del tipo declarado', () => {
  const texto = Buffer.from(JPG).toString('base64');
  const conSaltos = `data:image/jpeg;base64,${texto.slice(0, 10)}\r\n${texto.slice(10)}`;
  assert.equal(
    huellaDeArchivo(conSaltos, 'carpeta', 'clave'),
    huellaDeArchivo(`data:image/jpeg;base64,${texto}`, 'carpeta', 'clave'),
  );
});

test('sin clave, sin datos o con algo que no es un archivo en base64 no hay huella', () => {
  assert.equal(huellaDeArchivo(imagen(JPG), 'carpeta', undefined), null);
  assert.equal(huellaDeArchivo(imagen(JPG), 'carpeta', ''), null);
  assert.equal(huellaDeArchivo('https://ejemplo.test/foto.jpg', 'carpeta', 'clave'), null);
  assert.equal(huellaDeArchivo('data:image/jpeg;base64,', 'carpeta', 'clave'), null);
  assert.equal(huellaDeArchivo(42, 'carpeta', 'clave'), null);
});

test('subir dos veces la misma foto reutiliza el archivo de Cloudinary', async () => {
  process.env.CLOUDINARY_API_SECRET = 'secreto-de-prueba';
  const guardados = new Map<string, { secure_url: string; public_id: string }>();
  const llamadas: Record<string, unknown>[] = [];
  const subirOriginal = cloudinary.uploader.upload;
  (cloudinary.uploader as { upload: unknown }).upload = async (_a: string, o: Record<string, unknown>) => {
    llamadas.push(o);
    const id = `${o.folder}/${o.public_id}`;
    const previo = guardados.get(id);
    if (previo && o.overwrite === false) return { ...previo, existing: true, width: 10, height: 10, format: 'jpg' };
    const nuevo = { secure_url: `https://res.cloudinary.com/n/image/upload/v1/${id}.jpg`, public_id: id };
    guardados.set(id, nuevo);
    return { ...nuevo, width: 10, height: 10, format: 'jpg' };
  };
  try {
    const servicio = new UploadService();
    const primera = await servicio.uploadImage(imagen(JPG), CARPETAS_IMAGEN.ACTIVOS);
    const segunda = await servicio.uploadImage(imagen(JPG), CARPETAS_IMAGEN.ACTIVOS);
    const otra = await servicio.uploadImage(imagen([...JPG, 7]), CARPETAS_IMAGEN.ACTIVOS);
    assert.equal(primera.reutilizada, false);
    assert.equal(segunda.reutilizada, true);
    assert.equal(segunda.url, primera.url);
    assert.notEqual(otra.url, primera.url);
    assert.equal(guardados.size, 2);
    assert.ok(llamadas.every((l) => l.overwrite === false && /^[0-9a-f]{64}$/.test(String(l.public_id))));
  } finally {
    (cloudinary.uploader as { upload: unknown }).upload = subirOriginal;
  }
});
