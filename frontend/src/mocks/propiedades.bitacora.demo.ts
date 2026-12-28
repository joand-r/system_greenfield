import type { RegistroBitacora } from '../components/propiedades/dominio/bitacora';

export const bitacoraDemo = (): RegistroBitacora[] => {
  const en = (dias: number, hora: number, minuto = 0): string => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - dias);
    d.setUTCHours(hora + 4, minuto, 0, 0);
    return d.toISOString().replace('.000Z', 'Z');
  };
  const domingo = ((new Date().getUTCDay() + 6) % 7) + 1;

  const norte = {
    usuarioId: 101,
    usuario: 'Encargado Norte',
    rol: 'Encargado Propiedad',
    propiedadId: 1,
    propiedad: 'Propiedad Norte',
  };
  const sur = {
    usuarioId: 102,
    usuario: 'Encargado Sur',
    rol: 'Encargado Propiedad',
    propiedadId: 2,
    propiedad: 'Propiedad Sur',
  };
  const admin = {
    usuarioId: 103,
    usuario: 'Administrador',
    rol: 'Administrador',
    propiedadId: 1,
    propiedad: 'Propiedad Norte',
  };

  type Base = Omit<RegistroBitacora, 'id' | 'ip'>;
  const filas: Base[] = [
    {
      ...norte,
      fecha: en(0, 8, 15),
      accion: 'CREAR',
      tabla: 'prop_salida',
      registroId: 21,
      detalle: 'Registró la salida SA-0021',
      antes: null,
      despues: {
        Número: 'SA-0021',
        Depósito: 'Almacén Norte',
        Fecha: '2026-12-22',
        Estado: 'emitida',
        'Entregado a': 'Jornalero de ejemplo 1',
        Destino: 'campamento',
        Ítems: ['Urea × 20', 'Glifosato × 5'],
      },
    },
    {
      ...norte,
      fecha: en(0, 9, 40),
      accion: 'CREAR',
      tabla: 'prop_carga_combustible',
      registroId: 9,
      detalle: 'Registró la carga de combustible al equipo MQ-0001',
      antes: null,
      despues: {
        Equipo: 'MQ-0001',
        Tanque: 'Tanque Norte',
        Combustible: 'Diésel',
        Litros: 120,
        Lectura: 1540,
        'Tanque lleno': true,
        Operador: 'Operador de ejemplo 1',
      },
    },
    {
      ...sur,
      fecha: en(0, 10, 5),
      accion: 'CREAR',
      tabla: 'prop_salida',
      registroId: 22,
      detalle: 'Registró la salida SA-0022',
      antes: null,
      despues: {
        Número: 'SA-0022',
        Depósito: 'Almacén Sur',
        Estado: 'emitida',
        'Entregado a': 'Jornalero de ejemplo 3',
        Destino: 'campamento',
        Ítems: ['Aceite 15W40 × 4'],
      },
    },
    {
      ...norte,
      fecha: en(1, 3, 12),
      accion: 'CREAR',
      tabla: 'prop_salida',
      registroId: 20,
      detalle: 'Registró la salida SA-0020',
      antes: null,
      despues: {
        Número: 'SA-0020',
        Depósito: 'Almacén Norte',
        Estado: 'emitida',
        'Entregado a': 'Persona externa de ejemplo',
        Destino: 'campamento',
        Ítems: ['Cable eléctrico × 30'],
      },
    },
    {
      ...norte,
      fecha: en(1, 17, 20),
      accion: 'CREAR',
      tabla: 'prop_bitacora_equipo',
      registroId: 14,
      detalle: 'Registró el uso del equipo MQ-0001',
      antes: null,
      despues: {
        Equipo: 'MQ-0001',
        Operador: 'Operador de ejemplo 1',
        Labor: 'Arada',
        'Lectura inicial': 1520,
        'Lectura final': 1540,
      },
    },
    {
      ...norte,
      fecha: en(1, 10, 5),
      accion: 'EDITAR',
      tabla: 'prop_deposito',
      registroId: 3,
      detalle: 'Editó el depósito Tanque Norte',
      antes: { 'Capacidad (L)': 3000 },
      despues: { 'Capacidad (L)': 5000 },
    },
    {
      ...norte,
      fecha: en(2, 11, 30),
      accion: 'ANULAR',
      tabla: 'prop_salida',
      registroId: 18,
      detalle: 'Anuló la salida SA-0018',
      antes: { Estado: 'emitida' },
      despues: { Estado: 'anulada', 'Motivo de anulación': 'Error de cantidad' },
    },
    {
      ...norte,
      fecha: en(2, 16, 0),
      accion: 'CREAR',
      tabla: 'prop_incidente',
      registroId: 2,
      detalle: 'Registró el incidente de Cable eléctrico',
      antes: null,
      despues: {
        Ítem: 'Cable eléctrico',
        Depósito: 'Almacén Norte',
        Tipo: 'robo',
        Cantidad: 2,
        Costo: 120,
        Descripción: 'Faltante al abrir el almacén',
      },
    },
    {
      ...norte,
      fecha: en(3, 14, 10),
      accion: 'EDITAR',
      tabla: 'prop_equipo',
      registroId: 1,
      detalle: 'Editó el equipo MQ-0001',
      antes: { 'Lectura inicial': 1500 },
      despues: { 'Lectura inicial': 1200 },
    },
    {
      ...norte,
      fecha: en(3, 15, 0),
      accion: 'CREAR',
      tabla: 'prop_ajuste',
      registroId: 5,
      detalle: 'Registró el ajuste de Glifosato',
      antes: null,
      despues: { Depósito: 'Almacén Norte', Ítem: 'Glifosato', Cantidad: -4, Motivo: 'Daño' },
    },
    {
      ...norte,
      fecha: en(4, 9, 0),
      accion: 'CREAR',
      tabla: 'prop_entrada',
      registroId: 6,
      detalle: 'Registró la entrada EN-0006',
      antes: null,
      despues: {
        Número: 'EN-0006',
        Depósito: 'Almacén Norte',
        Proveedor: 'Agroinsumos de ejemplo',
        Condición: 'contado',
        Ítems: ['Urea × 200 (costo 3.5)'],
      },
    },
    {
      ...sur,
      fecha: en(domingo, 13, 40),
      accion: 'CREAR',
      tabla: 'prop_traspaso',
      registroId: 4,
      detalle: 'Registró el traspaso TR-0004',
      antes: null,
      despues: { Número: 'TR-0004', Origen: 'Almacén Sur', Destino: 'Galpón Sur', Ítems: ['Semilla × 50'] },
    },
    {
      ...sur,
      fecha: en(2, 9, 30),
      accion: 'CREAR',
      tabla: 'prop_mantenimiento',
      registroId: 3,
      detalle: 'Registró el mantenimiento del equipo MQ-0002',
      antes: null,
      despues: { Equipo: 'MQ-0002', Tipo: 'preventivo', Lectura: 880, Descripción: 'Cambio de aceite y filtros' },
    },
    {
      ...admin,
      fecha: en(2, 8, 45),
      accion: 'EDITAR',
      tabla: 'lugar_personal',
      registroId: 1,
      detalle: 'Cambió los encargados de Propiedad Norte',
      antes: { Encargados: ['Encargado Norte'] },
      despues: { Encargados: ['Encargado Norte', 'Encargado Sur'] },
    },
    {
      ...admin,
      fecha: en(2, 8, 50),
      accion: 'CREAR',
      tabla: 'prop_persona',
      registroId: 5,
      detalle: 'Registró a la persona Operador de ejemplo 2',
      antes: null,
      despues: {
        Tipo: 'operador',
        Nombre: 'Operador de ejemplo 2',
        CI: '1000004',
        Propiedad: 'Propiedad Norte',
        Activo: true,
      },
    },
    {
      ...admin,
      fecha: en(1, 8, 20),
      accion: 'EDITAR',
      tabla: 'prop_persona',
      registroId: 2,
      detalle: 'Desactivó a la persona Jornalero de ejemplo 2',
      antes: { Activo: true },
      despues: { Activo: false },
    },
  ];

  for (let i = 0; i < 9; i++) {
    filas.push({
      ...sur,
      fecha: en(1, 12, i),
      accion: 'EDITAR',
      tabla: 'prop_item',
      registroId: 30 + i,
      detalle: `Editó el ítem Insumo de ejemplo ${i + 1}`,
      antes: { 'Stock mínimo': 10 },
      despues: { 'Stock mínimo': 0 },
    });
  }

  return filas
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((f, i) => ({ ...f, id: i + 1, ip: '192.0.2.10' }))
    .reverse();
};
