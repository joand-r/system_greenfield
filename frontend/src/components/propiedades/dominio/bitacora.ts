export interface RegistroBitacora {
  id: number;
  fecha: string;
  usuarioId: number;
  usuario: string;
  rol: string;
  accion: string;
  tabla: string;
  registroId: number;
  propiedadId: number | null;
  propiedad: string;
  detalle: string;
  antes: Record<string, unknown> | null;
  despues: Record<string, unknown> | null;
  ip: string;
}

export type Marca = 'anulacion' | 'perdida' | 'lectura' | 'horario' | 'rafaga';

export const INFO_MARCA: Record<Marca, { titulo: string; tono: 'aviso' | 'error' | 'info' }> = {
  anulacion: { titulo: 'Anulación', tono: 'error' },
  perdida: { titulo: 'Pérdida o ajuste negativo', tono: 'error' },
  lectura: { titulo: 'Cambió una lectura o un costo', tono: 'aviso' },
  horario: { titulo: 'Fuera de horario', tono: 'aviso' },
  rafaga: { titulo: 'Muchos cambios seguidos', tono: 'aviso' },
};

export const HORA_DESDE = 6;
export const HORA_HASTA = 21;
export const RAFAGA_CAMBIOS = 8;
export const RAFAGA_MINUTOS = 10;

export const MODULOS_BITACORA: { valor: string; titulo: string; tablas: string[] }[] = [
  {
    valor: 'inventario',
    titulo: 'Inventario',
    tablas: [
      'prop_item',
      'prop_deposito',
      'prop_entrada',
      'prop_salida',
      'prop_traspaso',
      'prop_conteo',
      'prop_ajuste',
      'prop_incidente',
    ],
  },
  {
    valor: 'equipos',
    titulo: 'Equipos y mantenimiento',
    tablas: ['prop_equipo', 'prop_bitacora_equipo', 'prop_plan_tarea', 'prop_mantenimiento', 'prop_solicitud_mant'],
  },
  { valor: 'combustible', titulo: 'Combustible', tablas: ['prop_carga_combustible'] },
  { valor: 'lotes', titulo: 'Lotes y campañas', tablas: ['lote', 'campana', 'lote_campana'] },
  {
    valor: 'personal',
    titulo: 'Personal y listas',
    tablas: ['prop_persona', 'lugar_personal', 'listas_valores_unicos'],
  },
];

export const moduloDe = (tabla: string): string => MODULOS_BITACORA.find((m) => m.tablas.includes(tabla))?.valor ?? '';

export type TipoAccion = 'registro' | 'edicion' | 'anulacion';

export const tipoAccion = (accion: string): TipoAccion =>
  accion === 'ANULAR'
    ? 'anulacion'
    : accion === 'EDITAR' || accion === 'GUARDAR' || accion === 'DIVIDIR'
      ? 'edicion'
      : 'registro';

const ZONA = 'America/La_Paz';

export const horaBolivia = (iso: string): { hora: number; domingo: boolean } => {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: ZONA,
    hour: 'numeric',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(new Date(iso));
  return {
    hora: Number(partes.find((x) => x.type === 'hour')?.value ?? 0),
    domingo: partes.find((x) => x.type === 'weekday')?.value === 'Sun',
  };
};

export const fueraDeHorario = (iso: string): boolean => {
  const { hora, domingo } = horaBolivia(iso);
  return domingo || hora < HORA_DESDE || hora >= HORA_HASTA;
};

const CAMPOS_LECTURA_O_COSTO = ['Lectura inicial', 'Consumo de referencia', 'Última lectura', 'Costo'];

export function calcularMarcas(registros: RegistroBitacora[]): Map<number, Marca[]> {
  const marcas = new Map<number, Marca[]>();
  const poner = (id: number, m: Marca) => marcas.set(id, [...(marcas.get(id) ?? []).filter((x) => x !== m), m]);

  registros.forEach((r) => {
    if (r.accion === 'ANULAR') poner(r.id, 'anulacion');
    if (r.tabla === 'prop_incidente' && r.accion === 'CREAR') poner(r.id, 'perdida');
    if (r.tabla === 'prop_ajuste' && r.accion === 'CREAR' && Number(r.despues?.['Cantidad']) < 0)
      poner(r.id, 'perdida');
    if (
      r.tabla === 'prop_conteo' &&
      r.accion === 'CERRAR' &&
      Array.isArray(r.despues?.['Ajustes']) &&
      (r.despues!['Ajustes'] as string[]).some((a) => a.includes(': -'))
    )
      poner(r.id, 'perdida');
    if (r.accion === 'EDITAR' && r.despues && Object.keys(r.despues).some((k) => CAMPOS_LECTURA_O_COSTO.includes(k)))
      poner(r.id, 'lectura');
    if (fueraDeHorario(r.fecha)) poner(r.id, 'horario');
  });

  const porUsuario = new Map<number, RegistroBitacora[]>();
  registros
    .filter((r) => tipoAccion(r.accion) !== 'registro')
    .forEach((r) => porUsuario.set(r.usuarioId, [...(porUsuario.get(r.usuarioId) ?? []), r]));
  porUsuario.forEach((lista) => {
    const o = [...lista].sort((a, b) => a.fecha.localeCompare(b.fecha));
    const ms = RAFAGA_MINUTOS * 60000;
    for (let i = 0; i + RAFAGA_CAMBIOS - 1 < o.length; i++) {
      if (new Date(o[i + RAFAGA_CAMBIOS - 1].fecha).getTime() - new Date(o[i].fecha).getTime() <= ms) {
        for (let j = i; j < o.length && new Date(o[j].fecha).getTime() - new Date(o[i].fecha).getTime() <= ms; j++)
          poner(o[j].id, 'rafaga');
      }
    }
  });
  return marcas;
}

export interface ResumenUsuario {
  usuarioId: number;
  usuario: string;
  rol: string;
  registros: number;
  ediciones: number;
  anulaciones: number;
  marcados: number;
  ultima: string;
}

export function resumenPorUsuario(registros: RegistroBitacora[], marcas: Map<number, Marca[]>): ResumenUsuario[] {
  const m = new Map<number, ResumenUsuario>();
  registros.forEach((r) => {
    const u = m.get(r.usuarioId) ?? {
      usuarioId: r.usuarioId,
      usuario: r.usuario,
      rol: r.rol,
      registros: 0,
      ediciones: 0,
      anulaciones: 0,
      marcados: 0,
      ultima: r.fecha,
    };
    const t = tipoAccion(r.accion);
    if (t === 'registro') u.registros++;
    else if (t === 'edicion') u.ediciones++;
    else u.anulaciones++;
    if ((marcas.get(r.id) ?? []).length) u.marcados++;
    if (r.fecha > u.ultima) u.ultima = r.fecha;
    m.set(r.usuarioId, u);
  });
  return [...m.values()].sort(
    (a, b) =>
      b.marcados - a.marcados ||
      b.registros + b.ediciones + b.anulaciones - (a.registros + a.ediciones + a.anulaciones),
  );
}

export const textoValor = (v: unknown): string =>
  v == null || v === ''
    ? '—'
    : typeof v === 'boolean'
      ? v
        ? 'Sí'
        : 'No'
      : Array.isArray(v)
        ? v.length
          ? v.map(String).join(', ')
          : '—'
        : String(v);

const FORMATO = new Intl.DateTimeFormat('es-BO', {
  timeZone: ZONA,
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export const fechaHoraBolivia = (iso: string): string => FORMATO.format(new Date(iso)).replace(',', '');

export const diaBolivia = (iso: string): string =>
  new Date(new Date(iso).getTime() - 4 * 3600000).toISOString().slice(0, 10);

const HORA = new Intl.DateTimeFormat('es-BO', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const horaDe = (iso: string): string => HORA.format(new Date(iso));

const DIA_LARGO = new Intl.DateTimeFormat('es-BO', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
export const etiquetaDia = (dia: string, hoy: string): string => {
  const ayer = new Date(new Date(`${hoy}T12:00:00Z`).getTime() - 86400000).toISOString().slice(0, 10);
  if (dia === hoy) return 'Hoy';
  if (dia === ayer) return 'Ayer';
  const t = DIA_LARGO.format(new Date(`${dia}T12:00:00Z`));
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export const tituloModulo = (tabla: string): string =>
  MODULOS_BITACORA.find((m) => m.tablas.includes(tabla))?.titulo ?? 'Otro';
