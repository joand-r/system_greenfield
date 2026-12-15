import type { ClaveLista, EstadoPropiedades, ListaValor } from '../components/propiedades/types';

/**
 * Datos DE EJEMPLO del módulo Propiedades (solo para ver las pantallas con VITE_DATOS_DEMO distinto de "false").
 * Todo es inventado: no hay datos reales aquí.
 */
export const datosDemoPropiedades = (): EstadoPropiedades => {
  // ── Listas ─────────────────────────────────────────────────────────────────────────────────────────
  const listas: ListaValor[] = [];
  const L = (lista: ClaveLista, nombres: string[], sistema: string[] = []) =>
    nombres.forEach((nombre) => listas.push({ id: listas.length + 1, lista, nombre, activo: true, sistema: sistema.includes(nombre) }));
  L('cat_consumible', ['Combustibles', 'Lubricantes', 'Agroquímicos', 'Fertilizantes', 'Semillas', 'Repuestos', 'Seguridad'], ['Combustibles']);
  L('cat_herramienta', ['Manuales', 'Eléctricas', 'Medición']);
  L('clase_equipo', ['Tractor', 'Cosechadora', 'Pulverizadora', 'Sembradora', 'Camioneta', 'Generador']);
  L('tipo_deposito', ['Almacén', 'Taller', 'Tanque de combustible'], ['Tanque de combustible']);
  L('unidad_medida', ['Unidad', 'Litro', 'Kilo']);
  L('unidad_compra', ['Bidón', 'Saco', 'Tambor', 'Bolsa', 'Caja']);
  L('uso_lote', ['Producción', 'Ensayo', 'Descanso']);
  L('cultivo', ['Soja', 'Maíz', 'Trigo', 'Girasol', 'Sorgo', 'Pastura']);
  L('labor', ['Siembra', 'Fumigación', 'Cosecha', 'Arada', 'Fertilización']);
  L('motivo_ajuste', ['Merma', 'Rotura', 'Pérdida', 'Robo', 'Vencimiento', 'Error de conteo', 'Donación']);
  const id = (lista: ClaveLista, nombre: string) => listas.find((l) => l.lista === lista && l.nombre === nombre)!.id;

  const dep = (propiedadId: number, n: number, codigo: string, nombre: string, tipo: string, resp: number, cap: number | null = null) => ({
    id: n, propiedadId, codigo, nombre, tipoId: id('tipo_deposito', tipo), responsableId: resp, capacidadL: cap, activo: true,
  });

  const item = (n: number, nombre: string, clase: 'consumible' | 'herramienta', cat: string, uni: string, min: number, extra: Partial<EstadoPropiedades['items'][number]> = {}) => ({
    id: n,
    codigo: `IT-${String(n).padStart(4, '0')}`,
    nombre,
    clase,
    categoriaId: id(clase === 'consumible' ? 'cat_consumible' : 'cat_herramienta', cat),
    unidadId: id('unidad_medida', uni),
    stockMinimo: min,
    envase: null,
    depositoHabitualId: null,
    ubicacion: '',
    compat: null,
    descripcion: '',
    fotoUrl: null,
    activo: true,
    ...extra,
  });
  const envase = (u: string, contenido: number, seguir = true) => ({ unidadCompraId: id('unidad_compra', u), contenido, seguirEnvases: seguir });

  return {
    miPersonalId: 1,
    propiedadActiva: 'todas',
    propiedades: [
      { id: 1, nombre: 'Propiedad Norte', inicial: 'N', personalIds: [1, 2, 3] },
      { id: 2, nombre: 'Propiedad Sur', inicial: 'S', personalIds: [4, 5] },
    ],
    personal: [
      { id: 1, nombre: 'Encargado Norte' },
      { id: 2, nombre: 'Operador Norte 1' },
      { id: 3, nombre: 'Operador Norte 2' },
      { id: 4, nombre: 'Encargado Sur' },
      { id: 5, nombre: 'Operador Sur' },
      { id: 6, nombre: 'Contabilidad' },
    ],
    talleres: [
      { id: 1, nombre: 'Taller Mecánico Central', direccion: 'Av. Principal 123' },
      { id: 2, nombre: 'Lubricentro del Norte', direccion: 'Calle Comercio 45' },
    ],
    proveedores: [
      { id: 1, nombre: 'Agro Insumos S.R.L.', nit: '1000001' },
      { id: 2, nombre: 'Combustibles del Este', nit: '1000002' },
      { id: 3, nombre: 'Ferretería Central', nit: null },
      { id: 4, nombre: 'Semillas del Valle', nit: '1000004' },
    ],
    activosDisponibles: [
      { id: 101, codigo: 'MQ-0004', nombre: 'Sembradora 12 líneas', tipo: 'MAQUINARIA', marcaModelo: 'Marca Y S-12', anio: 2021, identificador: 'Serie SB-12-77' },
      { id: 102, codigo: 'MQ-0005', nombre: 'Generador 50 kVA', tipo: 'MAQUINARIA', marcaModelo: 'Marca Z G-50', anio: 2018, identificador: 'Serie GN-50-12' },
      { id: 103, codigo: 'VH-0011', nombre: 'Camión 8 toneladas', tipo: 'VEHICULO', marcaModelo: 'Marca W C-8', anio: 2017, identificador: 'DEMO-456' },
    ],
    listas,
    depositos: [
      dep(1, 1, 'DEP-N1', 'Almacén Norte', 'Almacén', 1),
      dep(1, 2, 'DEP-N2', 'Taller Norte', 'Taller', 2),
      dep(1, 3, 'DEP-N3', 'Tanque diésel Norte', 'Tanque de combustible', 1, 10000),
      dep(2, 4, 'DEP-S1', 'Almacén Sur', 'Almacén', 4),
      dep(2, 5, 'DEP-S2', 'Tanque diésel Sur', 'Tanque de combustible', 4, 5000),
    ],
    items: [
      item(1, 'Diésel', 'consumible', 'Combustibles', 'Litro', 2000),
      item(2, 'Aceite 15W40', 'consumible', 'Lubricantes', 'Litro', 100, { envase: envase('Tambor', 200) }),
      item(3, 'Filtro de aceite', 'consumible', 'Repuestos', 'Unidad', 5, { depositoHabitualId: 2, ubicacion: 'Estante B2', compat: { claseIds: [], equipoIds: [1] }, descripcion: 'Código de parte: DEMO-1234' }),
      item(4, 'Filtro de combustible', 'consumible', 'Repuestos', 'Unidad', 5, { depositoHabitualId: 2, ubicacion: 'Estante B2' }),
      item(5, 'Glifosato', 'consumible', 'Agroquímicos', 'Litro', 100, { envase: envase('Bidón', 20) }),
      item(6, 'Urea', 'consumible', 'Fertilizantes', 'Kilo', 500, { envase: envase('Saco', 50) }),
      item(7, 'Semilla de soja', 'consumible', 'Semillas', 'Kilo', 800, { envase: envase('Bolsa', 40) }),
      item(8, 'Grasa multiuso', 'consumible', 'Lubricantes', 'Kilo', 40),
      item(9, 'Llave inglesa', 'herramienta', 'Manuales', 'Unidad', 4, { depositoHabitualId: 2 }),
      item(10, 'Taladro', 'herramienta', 'Eléctricas', 'Unidad', 1, { depositoHabitualId: 2 }),
      item(11, 'Calibrador', 'herramienta', 'Medición', 'Unidad', 1),
      item(12, 'Guantes de trabajo', 'consumible', 'Seguridad', 'Unidad', 80),
    ],
    entradas: [
      { id: 1, numero: 'EN-0001', depositoId: 3, proveedorId: 2, fecha: '2026-11-02', nroDocumento: 'F-1001', condicion: 'contado', pagada: true, vence: null, items: [{ itemId: 1, cantidad: 8000, costoUnit: 3.72 }] },
      { id: 2, numero: 'EN-0002', depositoId: 1, proveedorId: 1, fecha: '2026-11-05', nroDocumento: 'F-221', condicion: 'credito', pagada: false, vence: '2026-12-20', items: [{ itemId: 5, cantidad: 400, costoUnit: 38 }, { itemId: 6, cantidad: 2000, costoUnit: 5.2 }] },
      { id: 3, numero: 'EN-0003', depositoId: 1, proveedorId: 4, fecha: '2026-11-08', nroDocumento: 'F-77', condicion: 'contado', pagada: true, vence: null, items: [{ itemId: 7, cantidad: 3000, costoUnit: 11.5 }] },
      { id: 4, numero: 'EN-0004', depositoId: 2, proveedorId: 3, fecha: '2026-11-10', nroDocumento: 'F-5120', condicion: 'contado', pagada: true, vence: null, items: [{ itemId: 3, cantidad: 12, costoUnit: 85 }, { itemId: 4, cantidad: 10, costoUnit: 70 }, { itemId: 9, cantidad: 4, costoUnit: 120 }, { itemId: 10, cantidad: 2, costoUnit: 650 }, { itemId: 11, cantidad: 2, costoUnit: 180 }, { itemId: 2, cantidad: 600, costoUnit: 27.5 }, { itemId: 8, cantidad: 40, costoUnit: 22 }] },
      { id: 5, numero: 'EN-0005', depositoId: 5, proveedorId: 2, fecha: '2026-11-12', nroDocumento: 'F-1033', condicion: 'contado', pagada: true, vence: null, items: [{ itemId: 1, cantidad: 4000, costoUnit: 3.72 }] },
      { id: 6, numero: 'EN-0006', depositoId: 4, proveedorId: 1, fecha: '2026-11-14', nroDocumento: 'F-230', condicion: 'credito', pagada: false, vence: '2026-12-14', items: [{ itemId: 5, cantidad: 200, costoUnit: 38 }, { itemId: 6, cantidad: 1000, costoUnit: 5.2 }, { itemId: 12, cantidad: 60, costoUnit: 15 }] },
    ],
    salidas: [
      { id: 1, numero: 'SA-0001', depositoId: 1, fecha: '2026-11-15', responsableId: 2, equipoId: null, loteId: 1, labor: 'Fumigación', estado: 'emitida', motivoAnulacion: null, pedidoId: null, items: [{ itemId: 5, cantidad: 80, devuelto: 0 }] },
      { id: 2, numero: 'SA-0002', depositoId: 1, fecha: '2026-11-18', responsableId: 3, equipoId: null, loteId: 2, labor: 'Fertilización', estado: 'emitida', motivoAnulacion: null, pedidoId: null, items: [{ itemId: 6, cantidad: 600, devuelto: 0 }] },
      { id: 3, numero: 'SA-0003', depositoId: 2, fecha: '2026-11-20', responsableId: 2, equipoId: 1, loteId: null, labor: 'Mantenimiento', estado: 'emitida', motivoAnulacion: null, pedidoId: null, items: [{ itemId: 3, cantidad: 1, devuelto: 0 }, { itemId: 4, cantidad: 1, devuelto: 0 }, { itemId: 2, cantidad: 30, devuelto: 0 }, { itemId: 8, cantidad: 2, devuelto: 0 }] },
      { id: 4, numero: 'SA-0004', depositoId: 2, fecha: '2026-11-22', responsableId: 3, equipoId: null, loteId: null, labor: 'Reparación', estado: 'emitida', motivoAnulacion: null, pedidoId: null, items: [{ itemId: 9, cantidad: 1, devuelto: 0 }, { itemId: 10, cantidad: 1, devuelto: 1 }] },
      { id: 5, numero: 'SA-0005', depositoId: 1, fecha: '2026-11-25', responsableId: 2, equipoId: null, loteId: 1, labor: 'Siembra', estado: 'anulada', motivoAnulacion: 'Se cargó en el depósito equivocado', pedidoId: null, items: [{ itemId: 7, cantidad: 500, devuelto: 0 }] },
    ],
    traspasos: [{ id: 1, numero: 'TR-0001', origenId: 2, destinoId: 1, fecha: '2026-11-26', nota: 'Grasa para el almacén', items: [{ itemId: 8, cantidad: 5 }] }],
    incidentes: [],
    ajustes: [
      { id: 1, depositoId: 1, itemId: 6, fecha: '2026-11-28', cantidad: -20, motivoId: id('motivo_ajuste', 'Merma'), nota: 'Saco roto', conteoId: null },
      { id: 2, depositoId: 4, itemId: 12, fecha: '2026-11-28', cantidad: 2, motivoId: id('motivo_ajuste', 'Error de conteo'), nota: 'Diferencia del conteo', conteoId: 1 },
    ],
    conteos: [{ id: 1, depositoId: 4, fecha: '2026-11-28', estado: 'cerrada', lineas: [{ itemId: 5, sistema: 200, contado: 200 }, { itemId: 6, sistema: 1000, contado: 1000 }, { itemId: 12, sistema: 60, contado: 62 }] }],
    pedidos: [
      { id: 1, numero: 'PI-0001', propiedadId: 1, solicitanteId: 2, fecha: '2026-12-05', fechaNecesaria: '2026-12-12', estado: 'pendiente', labor: 'Fumigación', equipoId: 1, loteId: 1, nota: 'Para la segunda aplicación', motivoRechazo: null, items: [{ itemId: 5, cantidad: 40, detalle: 'Para la segunda aplicación' }, { itemId: 6, cantidad: 200 }] },
      { id: 2, numero: 'PI-0002', propiedadId: 1, solicitanteId: 3, fecha: '2026-12-03', fechaNecesaria: '2026-12-10', estado: 'aprobada', labor: 'Siembra', equipoId: null, loteId: 2, nota: '', motivoRechazo: null, items: [{ itemId: 7, cantidad: 300 }] },
      { id: 3, numero: 'PI-0003', propiedadId: 1, solicitanteId: 2, fecha: '2026-11-28', fechaNecesaria: '2026-11-30', estado: 'atendida', labor: 'Mantenimiento', equipoId: null, loteId: null, nota: '', motivoRechazo: null, items: [{ itemId: 3, cantidad: 2 }] },
      { id: 4, numero: 'PI-0004', propiedadId: 2, solicitanteId: 5, fecha: '2026-12-07', fechaNecesaria: '2026-12-15', estado: 'pendiente', labor: '', equipoId: null, loteId: null, nota: 'Reponer guantes', motivoRechazo: null, items: [{ itemId: 12, cantidad: 10 }] },
      { id: 5, numero: 'PI-0005', propiedadId: 1, solicitanteId: 3, fecha: '2026-11-20', fechaNecesaria: '2026-11-25', estado: 'rechazada', labor: 'Cosecha', equipoId: null, loteId: null, nota: '', motivoRechazo: 'Todavía hay stock suficiente', items: [{ itemId: 4, cantidad: 8 }] },
    ],
    equipos: [
      { id: 1, activoId: 11, codigo: 'MQ-0001', nombre: 'Tractor 150 HP', tipoActivo: 'MAQUINARIA', marcaModelo: 'Marca X 6150', anio: 2019, identificador: 'Serie TR-6150-01', propiedadId: 1, claseId: id('clase_equipo', 'Tractor'), tipoMedidor: 'horas', lecturaInicial: 1400, combustibleItemId: 1, consumoRef: 9, responsableId: 2, estado: 'operativo' },
      { id: 2, activoId: 12, codigo: 'MQ-0002', nombre: 'Cosechadora', tipoActivo: 'MAQUINARIA', marcaModelo: 'Marca X C-9', anio: 2020, identificador: 'Serie CS-09-33', propiedadId: 2, claseId: id('clase_equipo', 'Cosechadora'), tipoMedidor: 'horas', lecturaInicial: 850, combustibleItemId: 1, consumoRef: 38, responsableId: 5, estado: 'operativo' },
      { id: 3, activoId: 13, codigo: 'VH-0010', nombre: 'Camioneta de campo', tipoActivo: 'VEHICULO', marcaModelo: 'Marca W Pick-up', anio: 2022, identificador: 'DEMO-123', propiedadId: 1, claseId: id('clase_equipo', 'Camioneta'), tipoMedidor: 'km', lecturaInicial: 45000, combustibleItemId: 1, consumoRef: 12, responsableId: 3, estado: 'operativo' },
      { id: 4, activoId: 14, codigo: 'MQ-0003', nombre: 'Pulverizadora autopropulsada', tipoActivo: 'MAQUINARIA', marcaModelo: 'Marca Y P-30', anio: 2018, identificador: 'Serie PU-30-05', propiedadId: 1, claseId: id('clase_equipo', 'Pulverizadora'), tipoMedidor: 'horas', lecturaInicial: 300, combustibleItemId: 1, consumoRef: 14, responsableId: 2, estado: 'mantenimiento' },
    ],
    bitacora: [
      { id: 1, equipoId: 1, fecha: '2026-11-16', operadorId: 2, origen: 'Taller', destino: 'Lote Norte 1', loteId: 1, labor: 'Arada', lecturaInicial: 1500, lecturaFinal: 1520, nota: '' },
      { id: 2, equipoId: 1, fecha: '2026-11-23', operadorId: 2, origen: 'Almacén', destino: 'Lote Norte 2', loteId: 2, labor: 'Fertilización', lecturaInicial: 1520, lecturaFinal: 1535, nota: '' },
      { id: 3, equipoId: 3, fecha: '2026-11-20', operadorId: 3, origen: 'Almacén Norte', destino: 'Lote Norte 2', loteId: 2, labor: '', lecturaInicial: 45175, lecturaFinal: 45230, nota: 'Traslado de insumos' },
      { id: 4, equipoId: 2, fecha: '2026-11-26', operadorId: 5, origen: 'Galpón', destino: 'Lote Sur 1', loteId: 3, labor: 'Cosecha', lecturaInicial: 860, lecturaFinal: 880, nota: '' },
    ],
    planTareas: [
      { id: 1, equipoId: 1, nombre: 'Cambio de aceite de motor', cadaValor: 250, cadaDias: null, kit: [{ itemId: 2, cantidad: 12 }, { itemId: 3, cantidad: 1 }], ultimaFecha: null, ultimaLectura: null, activo: true },
      { id: 2, equipoId: 1, nombre: 'Cambio de filtros', cadaValor: 500, cadaDias: null, kit: [{ itemId: 3, cantidad: 1 }, { itemId: 4, cantidad: 1 }], ultimaFecha: null, ultimaLectura: null, activo: true },
      { id: 3, equipoId: 1, nombre: 'Engrase general', cadaValor: 50, cadaDias: null, kit: [{ itemId: 8, cantidad: 1 }], ultimaFecha: null, ultimaLectura: null, activo: true },
      { id: 4, equipoId: 3, nombre: 'Cambio de aceite', cadaValor: 5000, cadaDias: 180, kit: [{ itemId: 2, cantidad: 8 }, { itemId: 3, cantidad: 1 }], ultimaFecha: null, ultimaLectura: null, activo: true },
      { id: 5, equipoId: 3, nombre: 'Rotación de neumáticos', cadaValor: 10000, cadaDias: null, kit: [], ultimaFecha: null, ultimaLectura: null, activo: true },
      { id: 6, equipoId: 2, nombre: 'Revisión general', cadaValor: 200, cadaDias: null, kit: [], ultimaFecha: null, ultimaLectura: null, activo: true },
      { id: 7, equipoId: 4, nombre: 'Calibración de picos', cadaValor: null, cadaDias: 30, kit: [], ultimaFecha: null, ultimaLectura: null, activo: true },
    ],
    mantenimientos: [
      { id: 1, equipoId: 1, fecha: '2026-10-20', tipo: 'preventivo', lectura: 1450, descripcion: 'Cambio de aceite y engrase', tallerId: 1, costoManoObra: 350, tareaIds: [1, 3], insumos: [], salidaId: null },
      { id: 2, equipoId: 3, fecha: '2026-09-15', tipo: 'preventivo', lectura: 41200, descripcion: 'Cambio de aceite', tallerId: 2, costoManoObra: 200, tareaIds: [4], insumos: [], salidaId: null },
      { id: 3, equipoId: 4, fecha: '2026-12-01', tipo: 'correctivo', lectura: 320, descripcion: 'Reparación de la bomba', tallerId: null, costoManoObra: 1200, tareaIds: [], insumos: [], salidaId: null },
    ],
    cargas: [
      { id: 1, equipoId: 1, depositoId: 3, itemId: 1, fecha: '2026-11-16', litros: 120, lectura: 1520, tanqueLleno: true, operadorId: 2, loteId: 1, labor: 'Siembra' },
      { id: 2, equipoId: 1, depositoId: 3, itemId: 1, fecha: '2026-11-23', litros: 140, lectura: 1535, tanqueLleno: true, operadorId: 2, loteId: 2, labor: 'Arada' },
      { id: 3, equipoId: 3, depositoId: 3, itemId: 1, fecha: '2026-11-20', litros: 55, lectura: 45230, tanqueLleno: true, operadorId: 3, loteId: null, labor: '' },
      { id: 4, equipoId: 2, depositoId: 5, itemId: 1, fecha: '2026-11-26', litros: 300, lectura: 880, tanqueLleno: true, operadorId: 5, loteId: 3, labor: 'Cosecha' },
    ],
    lotes: [
      { id: 1, propiedadId: 1, codigo: 'LT-21', nombre: 'Lote Norte 1', superficieHa: 120, usoId: id('uso_lote', 'Producción'), activo: true, padreId: null },
      { id: 2, propiedadId: 1, codigo: 'LT-22', nombre: 'Lote Norte 2', superficieHa: 85, usoId: id('uso_lote', 'Producción'), activo: true, padreId: null },
      { id: 3, propiedadId: 2, codigo: 'LT-05', nombre: 'Lote Sur 1', superficieHa: 200, usoId: id('uso_lote', 'Producción'), activo: true, padreId: null },
      { id: 4, propiedadId: 1, codigo: 'LT-23', nombre: 'Lote Norte Ensayo', superficieHa: 10, usoId: id('uso_lote', 'Ensayo'), activo: true, padreId: null },
      { id: 5, propiedadId: 1, codigo: 'LT-21-A', nombre: 'LT-21-A', superficieHa: 70, usoId: id('uso_lote', 'Producción'), activo: true, padreId: 1 },
      { id: 6, propiedadId: 1, codigo: 'LT-21-B', nombre: 'LT-21-B', superficieHa: 50, usoId: id('uso_lote', 'Producción'), activo: true, padreId: 1 },
    ],
    campanas: [
      { id: 1, nombre: 'Verano 2026/27', tipo: 'verano', inicio: '2026-10-15', fin: null, estado: 'abierta' },
      { id: 2, nombre: 'Invierno 2026', tipo: 'invierno', inicio: '2026-04-01', fin: '2026-09-30', estado: 'cerrada' },
    ],
    lotesCampana: [
      { id: 1, loteId: 5, campanaId: 1, cultivoId: id('cultivo', 'Soja'), siembra: '2026-11-20', cosecha: null },
      { id: 5, loteId: 6, campanaId: 1, cultivoId: id('cultivo', 'Maíz'), siembra: '2026-11-22', cosecha: null },
      { id: 2, loteId: 2, campanaId: 1, cultivoId: id('cultivo', 'Maíz'), siembra: '2026-11-25', cosecha: null },
      { id: 3, loteId: 3, campanaId: 1, cultivoId: id('cultivo', 'Soja'), siembra: '2026-11-22', cosecha: null },
      { id: 4, loteId: 1, campanaId: 2, cultivoId: id('cultivo', 'Trigo'), siembra: '2026-05-10', cosecha: '2026-09-20' },
    ],
  };
};
