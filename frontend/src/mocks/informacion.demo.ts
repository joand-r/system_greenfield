import { jsPDF } from 'jspdf';
import { servidorDemo } from './vehiculos.demo';
import type { ActaInfo, DetalleInformacion, DocumentoVehiculo, SubirDocumento, VehiculoInfo } from '../components/vehiculos/informacion/types';

/** Datos de prueba de Información Vehicular (se usan con MODO_DEMO, ver config/env.ts): nombre + PDF. */

let siguienteId = 1;
const SUBE = 'Operadora';
const doc = (activo: number, nombre: string, fecha: string): DocumentoVehiculo => ({
  id: siguienteId++, activo_id: activo, nombre, archivo_nombre: `${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
  tamano_bytes: 150000 + activo * 9000 + nombre.length * 1300, subido_por: SUBE, created_at: `${fecha}T10:00:00`,
});

let documentos: DocumentoVehiculo[] = [
  doc(1, 'SOAT 2026', '2026-03-10'), doc(1, 'Seguro vehicular', '2026-01-15'), doc(1, 'Tarjeta de propiedad', '2025-08-02'),
  doc(2, 'SOAT 2026', '2026-02-11'), doc(2, 'Seguro vehicular', '2026-02-01'),
  doc(3, 'SOAT 2026', '2026-03-08'), doc(3, 'Inspección técnica', '2026-04-20'), doc(3, 'Roseta', '2026-05-01'),
  doc(4, 'SOAT 2026', '2026-06-30'), doc(4, 'Tarjeta de propiedad', '2025-09-12'),
  doc(5, 'SOAT moto', '2026-05-12'),
  doc(6, 'SOAT 2026', '2026-02-20'), doc(6, 'Contrato de comodato', '2026-05-04'),
  doc(7, 'Seguro vehicular', '2026-04-10'),
  doc(10, 'SOAT 2026', '2026-03-03'),
];

/** Archivos que sube el usuario en el demo (los de ejemplo se generan al abrirlos) */
const subidos = new Map<string, Blob>();

const espera = <T,>(v: T, ms = 350): Promise<T> => new Promise((r) => setTimeout(() => r(JSON.parse(JSON.stringify(v))), ms));
const fallar = (m: string): Promise<never> => new Promise((_, rej) => setTimeout(() => rej(new Error(m)), 350));

const propios = (id: number | string) => documentos.filter((d) => String(d.activo_id) === String(id));
const total = (id: number | string) => propios(id).length;
const resumen = (id: number | string) => ({
  docs_total: total(id),
  documentos: propios(id).sort((a, b) => a.created_at.localeCompare(b.created_at)).map(({ id: did, nombre, archivo_nombre, tamano_bytes }) => ({ id: did, nombre, archivo_nombre, tamano_bytes })),
});

/** PDF de ejemplo con el nombre del documento */
const pdfDeEjemplo = (d: DocumentoVehiculo, placa: string): Blob => {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.text(d.nombre, 20, 30);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.text(`Vehículo: ${placa}`, 20, 44);
  pdf.setTextColor(120);
  pdf.text('Documento de ejemplo (modo demo).', 20, 60);
  return pdf.output('blob');
};

/** Actas de ejemplo: una por cada entrega de los datos de prueba, ligadas a su actividad */
let actividadDe = new Map<string, string>();
let sembrado = false;
const sembrarActas = async () => {
  if (sembrado) return;
  sembrado = true;
  const entregas = await servidorDemo.listarActividades({ tipo: 'ENTREGA' });
  for (const e of entregas) {
    if (Array.from(actividadDe.values()).includes(String(e.id))) continue;
    const a: any = await servidorDemo.obtenerActividad(e.id);
    const n = doc(Number(a.activo_id), `Acta de entrega - ${a.receptor_nombre}`, String(a.fecha_inicio));
    n.archivo_nombre = `Acta de entrega ${a.veh_placa} - ${a.receptor_nombre}.pdf`;
    documentos.push(n);
    actividadDe.set(String(n.id), String(a.id));
  }
};

export const servidorInformacionDemo = {
  actas: async (): Promise<ActaInfo[]> => {
    await sembrarActas();
    const salida: ActaInfo[] = [];
    for (const d of documentos) {
      const aid = actividadDe.get(String(d.id));
      if (!aid) continue;
      const a: any = await servidorDemo.obtenerActividad(aid);
      salida.push({ ...d, actividad_id: a.id, colaborador: a.receptor_nombre, cargo: a.receptor_cargo, placa: a.veh_placa, fecha_entrega: a.fecha_inicio, vigente: !a.baja_id });
    }
    salida.sort((x, y) => x.colaborador.localeCompare(y.colaborador) || y.fecha_entrega.localeCompare(x.fecha_entrega));
    return espera(salida, 250);
  },

  vehiculos: async (q = ''): Promise<VehiculoInfo[]> => {
    await sembrarActas();
    const lista = await servidorDemo.buscarVehiculos(q);
    return espera(lista.map((v) => ({ ...(v as unknown as VehiculoInfo), ...resumen(v.id) })), 250);
  },

  detalle: async (id: unknown): Promise<DetalleInformacion> => {
    await sembrarActas();
    const v = (await servidorDemo.buscarVehiculos('')).find((x) => String(x.id) === String(id));
    if (!v) return fallar('Vehículo no encontrado');
    return espera({
      vehiculo: { ...(v as unknown as VehiculoInfo), ...resumen(v.id) },
      documentos: documentos.filter((d) => String(d.activo_id) === String(id)).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    });
  },

  subir: async (activoId: unknown, d: SubirDocumento) => {
    if (!d.nombre.trim()) return fallar('Escribe el nombre del documento');
    const nuevo = doc(Number(activoId), d.nombre.trim(), new Date().toISOString().slice(0, 10));
    nuevo.archivo_nombre = d.archivo.name;
    nuevo.tamano_bytes = d.archivo.size;
    nuevo.created_at = new Date().toISOString();
    documentos.push(nuevo);
    if (d.actividad_id) actividadDe.set(String(nuevo.id), String(d.actividad_id));
    subidos.set(String(nuevo.id), d.archivo);
    return espera({ id: nuevo.id });
  },

  eliminar: async (id: unknown) => {
    documentos = documentos.filter((x) => String(x.id) !== String(id));
    subidos.delete(String(id));
    return espera({ ok: true }, 200);
  },

  archivo: async (id: unknown): Promise<Blob> => {
    const d = documentos.find((x) => String(x.id) === String(id));
    if (!d) return fallar('Documento no encontrado');
    const propio = subidos.get(String(id));
    if (propio) return propio;
    const v = (await servidorDemo.buscarVehiculos('')).find((x) => String(x.id) === String(d.activo_id));
    return pdfDeEjemplo(d, v?.placa ?? '');
  },
};
