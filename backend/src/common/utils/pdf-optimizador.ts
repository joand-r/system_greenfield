import { Logger } from '@nestjs/common';

export interface ResultadoPdf {
  buffer: Buffer;
  tamanoOriginal: number;
  tamanoFinal: number;
  /** true si el PDF quedó más pequeño y se usa la versión optimizada */
  optimizado: boolean;
}

const log = new Logger('PdfOptimizador');

/** Una optimización a la vez: cada una usa unos 100 MB de memoria y el servidor gratis tiene 512 MB */
let cola: Promise<unknown> = Promise.resolve();

/**
 * Optimiza un PDF SIN perder calidad: recomprime los flujos con el máximo nivel y empaqueta los objetos.
 * El texto, las imágenes, las fuentes y las páginas quedan idénticos; solo cambia cómo se guardan los bytes.
 *
 * Es de "mejor esfuerzo": si el PDF está protegido, dañado o no mejora, devuelve el original sin cambios.
 * Usa qpdf compilado a WASM (corre dentro de Node, no necesita programas instalados en el servidor).
 */
export function optimizarPdf(entrada: Buffer): Promise<ResultadoPdf> {
  const tarea = cola.then(
    () => ejecutar(entrada),
    () => ejecutar(entrada),
  );
  cola = tarea.catch(() => undefined);
  return tarea;
}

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

async function ejecutar(entrada: Buffer): Promise<ResultadoPdf> {
  const igual: ResultadoPdf = { buffer: entrada, tamanoOriginal: entrada.length, tamanoFinal: entrada.length, optimizado: false };
  try {
    const qpdf = await nuevaInstancia();
    qpdf.FS.writeFile('/in.pdf', entrada);
    // 0 = bien, 3 = bien con advertencias (igual genera la salida); 2 = no se pudo (protegido, dañado...)
    const rc = correr(qpdf, ['--recompress-flate', '--compression-level=9', '--object-streams=generate', '--stream-data=compress', '/in.pdf', '/out.pdf']);
    if (rc !== 0 && rc !== 3) return igual;

    const salida = Buffer.from(qpdf.FS.readFile('/out.pdf'));
    if (salida.length >= entrada.length) return igual;
    if (salida.subarray(0, 5).toString('latin1') !== '%PDF-') return igual;

    // Seguridad extra: debe tener las mismas páginas que el original
    const [a, b] = [await paginas(entrada), await paginas(salida)];
    if (!a || a !== b) {
      log.warn(`Se descartó la versión optimizada: páginas ${a ?? '?'} vs ${b ?? '?'}`);
      return igual;
    }

    return { buffer: salida, tamanoOriginal: entrada.length, tamanoFinal: salida.length, optimizado: true };
  } catch (e: any) {
    log.warn(`No se pudo optimizar el PDF; se guarda el original: ${e?.message || e}`);
    return igual;
  }
}
