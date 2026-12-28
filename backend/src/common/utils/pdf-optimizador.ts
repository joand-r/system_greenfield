import { Logger } from '@nestjs/common';
import { comoErrorPg } from '@/common/tipos/errores';

type FuncionSharp = ((entrada?: Buffer | string, opciones?: import('sharp').SharpOptions) => import('sharp').Sharp) & {
  cache(opciones: boolean | { memory?: number; files?: number; items?: number }): unknown;
  concurrency(hilos?: number): number;
};

export interface ResultadoPdf {
  buffer: Buffer;
  tamanoOriginal: number;
  tamanoFinal: number;
  optimizado: boolean;
  calidadReducida: boolean;
}

const log = new Logger('PdfOptimizador');

const NIVELES_IMAGEN = [
  { calidad: 82, maxLado: 2300 },
  { calidad: 72, maxLado: 1750 },
  { calidad: 62, maxLado: 1300 },
];
const MIN_BYTES_IMAGEN = 30 * 1024;

let cola: Promise<unknown> = Promise.resolve();

export function optimizarPdf(entrada: Buffer, limite: number): Promise<ResultadoPdf> {
  return enCola(() => ejecutar(entrada, limite));
}

function enCola<T>(tarea: () => Promise<T>): Promise<T> {
  const t = cola.then(tarea, tarea);
  cola = t.catch(() => undefined);
  return t;
}

const A4 = { ancho: 595.28, alto: 841.89, margen: 24 };
const FOTO = { maxLado: 2000, calidad: 80 };

export function fotosAPdf(fotos: Buffer[], limite: number): Promise<ResultadoPdf> {
  return enCola(async () => {
    const pdf = await construirPdf(fotos);
    const r = await ejecutar(pdf, limite);
    return { ...r, tamanoOriginal: fotos.reduce((t, f) => t + f.length, 0), optimizado: true };
  });
}

async function construirPdf(fotos: Buffer[]): Promise<Buffer> {
  const { PDFDocument } = require('pdf-lib') as typeof import('pdf-lib');
  const sharp = require('sharp') as FuncionSharp;
  sharp.cache(false);
  sharp.concurrency(1);

  const doc = await PDFDocument.create();
  for (let i = 0; i < fotos.length; i++) {
    let jpeg: { data: Buffer; info: { width: number; height: number } };
    try {
      jpeg = await sharp(fotos[i], { failOn: 'none' })
        .rotate()
        .flatten({ background: '#ffffff' })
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

interface InstanciaQpdf {
  callMain(args: string[]): unknown;
  FS: {
    writeFile(ruta: string, datos: Uint8Array): void;
    readFile(ruta: string): Uint8Array;
  };
}

async function nuevaInstancia(): Promise<InstanciaQpdf> {
  const crearModulo = require('@neslinesli93/qpdf-wasm') as (
    opciones: Record<string, unknown>,
  ) => Promise<InstanciaQpdf>;
  const wasm = require.resolve('@neslinesli93/qpdf-wasm/dist/qpdf.wasm');
  return crearModulo({ locateFile: () => wasm, noInitialRun: true, print: () => undefined, printErr: () => undefined });
}

function correr(qpdf: InstanciaQpdf, args: string[]): number {
  try {
    return Number(qpdf.callMain(args)) || 0;
  } catch (causa) {
    const e = comoErrorPg(causa);
    return typeof e?.status === 'number' ? e.status : 99;
  }
}

async function paginas(pdf: Buffer): Promise<number | null> {
  const qpdf = await nuevaInstancia();
  qpdf.FS.writeFile('/x.pdf', pdf);
  if (correr(qpdf, ['--json', '--json-key=pages', '/x.pdf', '/x.json']) !== 0) return null;
  const json = JSON.parse(Buffer.from(qpdf.FS.readFile('/x.json')).toString('utf8'));
  return Array.isArray(json?.pages) ? json.pages.length : null;
}

async function sinPerdida(entrada: Buffer): Promise<Buffer | null> {
  const qpdf = await nuevaInstancia();
  qpdf.FS.writeFile('/in.pdf', entrada);
  const rc = correr(qpdf, [
    '--recompress-flate',
    '--compression-level=9',
    '--object-streams=generate',
    '--stream-data=compress',
    '/in.pdf',
    '/out.pdf',
  ]);
  if (rc !== 0 && rc !== 3) return null;
  const salida = Buffer.from(qpdf.FS.readFile('/out.pdf'));
  if (salida.length >= entrada.length || salida.subarray(0, 5).toString('latin1') !== '%PDF-') return null;
  return salida;
}

async function reducirImagenes(entrada: Buffer, calidad: number, maxLado: number): Promise<Buffer | null> {
  const { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFArray } = require('pdf-lib') as typeof import('pdf-lib');
  const sharp = require('sharp') as FuncionSharp;
  sharp.cache(false);
  sharp.concurrency(1);

  const doc = await PDFDocument.load(entrada, { updateMetadata: false });
  const ctx = doc.context;
  const nombre = (n: string) => PDFName.of(n);
  const esJpeg = (f: unknown) =>
    f === nombre('DCTDecode') || (f instanceof PDFArray && f.size() === 1 && f.get(0) === nombre('DCTDecode'));

  let cambiadas = 0;
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const d = obj.dict;
    if (d.get(nombre('Subtype')) !== nombre('Image')) continue;
    if (!esJpeg(d.get(nombre('Filter')))) continue;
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
      const salida = await img
        .resize(ancho, alto, { fit: 'fill' })
        .jpeg({ quality: calidad, mozjpeg: true })
        .toBuffer({ resolveWithObject: true });
      if (salida.info.channels !== meta.channels || salida.data.length >= bytes.length * 0.95) continue;

      d.set(nombre('Width'), PDFNumber.of(salida.info.width));
      d.set(nombre('Height'), PDFNumber.of(salida.info.height));
      d.set(nombre('Length'), PDFNumber.of(salida.data.length));
      ctx.assign(ref, PDFRawStream.of(d, new Uint8Array(salida.data)));
      cambiadas++;
    } catch (causa) {
      const e = comoErrorPg(causa);
      log.warn(`Una imagen no se pudo reducir y se dejó igual: ${e?.message || e}`);
    }
  }
  if (!cambiadas) return null;
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}

async function ejecutar(entrada: Buffer, limite: number): Promise<ResultadoPdf> {
  const resultado = (buffer: Buffer, calidadReducida: boolean): ResultadoPdf => ({
    buffer,
    tamanoOriginal: entrada.length,
    tamanoFinal: buffer.length,
    optimizado: buffer !== entrada,
    calidadReducida,
  });

  try {
    const sinPerder = await sinPerdida(entrada);
    let mejor = sinPerder ?? entrada;
    let calidadReducida = false;

    if (mejor.length > limite) {
      for (const nivel of NIVELES_IMAGEN) {
        let candidato: Buffer | null = null;
        try {
          candidato = await reducirImagenes(entrada, nivel.calidad, nivel.maxLado);
        } catch (causa) {
          const e = comoErrorPg(causa);
          log.warn(`No se pudieron reducir las imágenes (${e?.message || e}); se guarda sin reducir`);
          break;
        }
        if (!candidato) break;
        candidato = (await sinPerdida(candidato)) ?? candidato;
        if (candidato.length < mejor.length) {
          mejor = candidato;
          calidadReducida = true;
        }
        if (mejor.length <= limite) break;
      }
    }

    if (mejor === entrada) return resultado(entrada, false);

    const [a, b] = [await paginas(entrada), await paginas(mejor)];
    if (!a || a !== b) {
      log.warn(`Se descartó la versión optimizada: páginas ${a ?? '?'} vs ${b ?? '?'}`);
      return resultado(entrada, false);
    }
    return resultado(mejor, calidadReducida);
  } catch (causa) {
    const e = comoErrorPg(causa);
    log.warn(`No se pudo optimizar el PDF; se guarda el original: ${e?.message || e}`);
    return resultado(entrada, false);
  }
}
