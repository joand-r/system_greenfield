import { Logger } from '@nestjs/common';

export interface ResultadoPdf {
  buffer: Buffer;
  tamanoOriginal: number;
  tamanoFinal: number;
  /** true si el PDF quedó más pequeño y se usa la versión optimizada */
  optimizado: boolean;
  /** true si hubo que reducir un poco la calidad de las imágenes para que cupiera en el límite */
  calidadReducida: boolean;
}

const log = new Logger('PdfOptimizador');

/**
 * Pasos para reducir imágenes cuando el PDF sigue pasando del límite: de menos a más.
 * `maxLado` es el lado más largo en píxeles (A4 a 200 / 150 / 110 ppp), `calidad` la calidad JPEG.
 * El texto y los gráficos vectoriales no se tocan nunca.
 */
const NIVELES_IMAGEN = [
  { calidad: 82, maxLado: 2300 },
  { calidad: 72, maxLado: 1750 },
  { calidad: 62, maxLado: 1300 },
];
/** Las imágenes más chicas que esto (logos, sellos) no se tocan */
const MIN_BYTES_IMAGEN = 30 * 1024;

/** Una optimización a la vez: cada una usa memoria y el servidor gratis tiene 512 MB */
let cola: Promise<unknown> = Promise.resolve();

/**
 * Optimiza un PDF para que quepa en `limite` bytes.
 *  1. Sin perder nada: recomprime los datos y empaqueta los objetos (texto, imágenes y páginas quedan idénticos).
 *  2. Solo si aún pesa más que el límite: reduce un poco la calidad de las imágenes, por pasos, hasta que quepa.
 *
 * Es de "mejor esfuerzo": si el PDF está protegido o dañado, devuelve el original sin cambios.
 * Usa qpdf (WASM), pdf-lib y sharp: corren dentro de Node, sin programas instalados en el servidor.
 */
export function optimizarPdf(entrada: Buffer, limite: number): Promise<ResultadoPdf> {
  return enCola(() => ejecutar(entrada, limite));
}

/** Pone la tarea al final de la cola (una a la vez) */
function enCola<T>(tarea: () => Promise<T>): Promise<T> {
  const t = cola.then(tarea, tarea);
  cola = t.catch(() => undefined);
  return t;
}

/** Tamaño de página A4 en puntos */
const A4 = { ancho: 595.28, alto: 841.89, margen: 24 };
/** Las fotos se aligeran al convertirlas: lado más largo y calidad JPEG */
const FOTO = { maxLado: 2000, calidad: 80 };

/**
 * Convierte fotos (JPG, PNG o WebP) en UN solo PDF: una foto por página, en el orden recibido.
 *  - Corrige la rotación que traen las fotos de celular (EXIF), para que no queden de costado.
 *  - Aligera cada foto (2000 px, calidad 80): una foto de 5 MB queda en unos 400 KB y se lee igual.
 *  - La página es A4, vertical u horizontal según la foto, con la imagen centrada.
 * Después pasa por el mismo optimizador que los PDF, para que quepa en `limite`.
 * Lanza un error si alguna imagen no se puede leer.
 */
export function fotosAPdf(fotos: Buffer[], limite: number): Promise<ResultadoPdf> {
  return enCola(async () => {
    const pdf = await construirPdf(fotos);
    const r = await ejecutar(pdf, limite);
    // El "tamaño original" que se muestra es el de las fotos que subió la persona
    return { ...r, tamanoOriginal: fotos.reduce((t, f) => t + f.length, 0), optimizado: true };
  });
}

async function construirPdf(fotos: Buffer[]): Promise<Buffer> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { PDFDocument } = require('pdf-lib');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const sharp = require('sharp');
  sharp.cache(false);
  sharp.concurrency(1);

  const doc = await PDFDocument.create();
  for (let i = 0; i < fotos.length; i++) {
    let jpeg: { data: Buffer; info: { width: number; height: number } };
    try {
      jpeg = await sharp(fotos[i], { failOn: 'none' })
        .rotate() // aplica la orientación EXIF
        .flatten({ background: '#ffffff' }) // PNG con transparencia → fondo blanco
        .resize(FOTO.maxLado, FOTO.maxLado, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: FOTO.calidad, mozjpeg: true })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new Error(`La foto ${i + 1} no se pudo leer. Prueba con otra o guárdala como JPG.`);
    }
    const { width, height } = jpeg.info;
    const vertical = height >= width;
    const [pw, ph] = vertical ? [A4.ancho, A4.alto] : [A4.alto, A4.ancho];
    const escala = Math.min((pw - 2 * A4.margen) / width, (ph - 2 * A4.margen) / height);
    const w = width * escala;
    const h = height * escala;
    const imagen = await doc.embedJpg(jpeg.data);
    const pagina = doc.addPage([pw, ph]);
    pagina.drawImage(imagen, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  }
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}

// ───────────────────────────── qpdf (WASM) ─────────────────────────────

/** qpdf (WASM) solo admite una ejecución por instancia: cada tarea crea la suya */
async function nuevaInstancia(): Promise<any> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const crearModulo = require('@neslinesli93/qpdf-wasm');
  const wasm = require.resolve('@neslinesli93/qpdf-wasm/dist/qpdf.wasm');
  return crearModulo({ locateFile: () => wasm, noInitialRun: true, print: () => undefined, printErr: () => undefined });
}

function correr(qpdf: any, args: string[]): number {
  try {
    return Number(qpdf.callMain(args)) || 0;
  } catch (e: any) {
    return typeof e?.status === 'number' ? e.status : 99;
  }
}

/** Cantidad de páginas según qpdf (se pide como JSON a un archivo en memoria), o null si no se pudo leer */
async function paginas(pdf: Buffer): Promise<number | null> {
  const qpdf = await nuevaInstancia();
  qpdf.FS.writeFile('/x.pdf', pdf);
  if (correr(qpdf, ['--json', '--json-key=pages', '/x.pdf', '/x.json']) !== 0) return null;
  const json = JSON.parse(Buffer.from(qpdf.FS.readFile('/x.json')).toString('utf8'));
  return Array.isArray(json?.pages) ? json.pages.length : null;
}

/** Paso 1, sin pérdida. Devuelve null si no se pudo o no mejora */
async function sinPerdida(entrada: Buffer): Promise<Buffer | null> {
  const qpdf = await nuevaInstancia();
  qpdf.FS.writeFile('/in.pdf', entrada);
  // 0 = bien, 3 = bien con advertencias (igual genera la salida); 2 = no se pudo (protegido, dañado...)
  const rc = correr(qpdf, ['--recompress-flate', '--compression-level=9', '--object-streams=generate', '--stream-data=compress', '/in.pdf', '/out.pdf']);
  if (rc !== 0 && rc !== 3) return null;
  const salida = Buffer.from(qpdf.FS.readFile('/out.pdf'));
  if (salida.length >= entrada.length || salida.subarray(0, 5).toString('latin1') !== '%PDF-') return null;
  return salida;
}

// ───────────────────────────── pdf-lib + sharp ─────────────────────────────

/** Paso 2, con pérdida leve: vuelve a comprimir las imágenes JPEG y limita su resolución. Devuelve null si no cambió nada */
async function reducirImagenes(entrada: Buffer, calidad: number, maxLado: number): Promise<Buffer | null> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFArray } = require('pdf-lib');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const sharp = require('sharp');
  // Poca memoria: sin caché y de a una imagen (el servidor gratis tiene 512 MB)
  sharp.cache(false);
  sharp.concurrency(1);

  const doc = await PDFDocument.load(entrada, { updateMetadata: false }); // falla si está cifrado: se queda el original
  const ctx = doc.context;
  const nombre = (n: string) => PDFName.of(n);
  const esJpeg = (f: any) => f === nombre('DCTDecode') || (f instanceof PDFArray && f.size() === 1 && f.get(0) === nombre('DCTDecode'));

  let cambiadas = 0;
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const d = obj.dict;
    if (d.get(nombre('Subtype')) !== nombre('Image')) continue;
    if (!esJpeg(d.get(nombre('Filter')))) continue;
    // Casos delicados (máscaras, tablas de decodificación, CMYK): se dejan como están
    if (d.has(nombre('Mask')) || d.has(nombre('Decode')) || d.has(nombre('ImageMask'))) continue;
    if (d.get(nombre('ColorSpace')) === nombre('DeviceCMYK')) continue;

    const bytes: Uint8Array = obj.contents;
    if (bytes.length < MIN_BYTES_IMAGEN) continue;

    try {
      const img = sharp(Buffer.from(bytes), { failOn: 'none' });
      const meta = await img.metadata();
      if (!meta.width || !meta.height || !meta.channels || meta.channels === 4) continue;
      const escala = Math.min(1, maxLado / Math.max(meta.width, meta.height));
      const ancho = Math.max(1, Math.round(meta.width * escala));
      const alto = Math.max(1, Math.round(meta.height * escala));
      const salida = await img.resize(ancho, alto, { fit: 'fill' }).jpeg({ quality: calidad, mozjpeg: true }).toBuffer({ resolveWithObject: true });
      // Solo se cambia si queda claramente más pequeña y con los mismos canales de color
      if (salida.info.channels !== meta.channels || salida.data.length >= bytes.length * 0.95) continue;

      d.set(nombre('Width'), PDFNumber.of(salida.info.width));
      d.set(nombre('Height'), PDFNumber.of(salida.info.height));
      d.set(nombre('Length'), PDFNumber.of(salida.data.length));
      ctx.assign(ref, PDFRawStream.of(d, new Uint8Array(salida.data)));
      cambiadas++;
    } catch (e: any) {
      log.warn(`Una imagen no se pudo reducir y se dejó igual: ${e?.message || e}`);
    }
  }
  if (!cambiadas) return null;
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}

// ───────────────────────────── Orquestación ─────────────────────────────

async function ejecutar(entrada: Buffer, limite: number): Promise<ResultadoPdf> {
  const resultado = (buffer: Buffer, calidadReducida: boolean): ResultadoPdf => ({
    buffer,
    tamanoOriginal: entrada.length,
    tamanoFinal: buffer.length,
    optimizado: buffer !== entrada,
    calidadReducida,
  });

  try {
    // Paso 1: sin perder nada
    const sinPerder = await sinPerdida(entrada);
    let mejor = sinPerder ?? entrada;
    let calidadReducida = false;

    // Paso 2: solo si todavía no cabe, reducir imágenes de a poco
    if (mejor.length > limite) {
      for (const nivel of NIVELES_IMAGEN) {
        let candidato: Buffer | null = null;
        try {
          candidato = await reducirImagenes(entrada, nivel.calidad, nivel.maxLado);
        } catch (e: any) {
          log.warn(`No se pudieron reducir las imágenes (${e?.message || e}); se guarda sin reducir`);
          break;
        }
        if (!candidato) break; // no hay imágenes que reducir
        candidato = (await sinPerdida(candidato)) ?? candidato; // volver a empaquetar
        if (candidato.length < mejor.length) {
          mejor = candidato;
          calidadReducida = true;
        }
        if (mejor.length <= limite) break;
      }
    }

    if (mejor === entrada) return resultado(entrada, false);

    // Seguridad extra: debe tener las mismas páginas que el original
    const [a, b] = [await paginas(entrada), await paginas(mejor)];
    if (!a || a !== b) {
      log.warn(`Se descartó la versión optimizada: páginas ${a ?? '?'} vs ${b ?? '?'}`);
      return resultado(entrada, false);
    }
    return resultado(mejor, calidadReducida);
  } catch (e: any) {
    log.warn(`No se pudo optimizar el PDF; se guarda el original: ${e?.message || e}`);
    return resultado(entrada, false);
  }
}
