export const TABLAS_PROPIEDADES = [
  'listas_valores_unicos',
  'lugar_personal',
  'prop_persona',
  'prop_deposito',
  'prop_item',
  'prop_entrada',
  'prop_salida',
  'prop_traspaso',
  'prop_conteo',
  'prop_ajuste',
  'prop_incidente',
  'prop_equipo',
  'prop_bitacora_equipo',
  'prop_plan_tarea',
  'prop_mantenimiento',
  'prop_solicitud_mant',
  'prop_carga_combustible',
  'lote',
  'campana',
  'lote_campana',
];

const VERBO: Record<string, string> = {
  CREAR: 'Registró',
  EDITAR: 'Editó',
  ANULAR: 'Anuló',
  DEVOLVER: 'Registró una devolución de',
  CERRAR: 'Cerró',
  DIVIDIR: 'Dividió',
  GUARDAR: 'Guardó',
  CANCELAR: 'Canceló',
  APROBAR: 'Aprobó',
  OBSERVAR: 'Observó',
  RECHAZAR: 'Rechazó',
  REENVIAR: 'Reenvió',
};

const ENTIDAD: Record<string, string> = {
  listas_valores_unicos: 'el valor de lista',
  lugar_personal: 'los encargados de',
  prop_persona: 'a la persona',
  prop_deposito: 'el depósito',
  prop_item: 'el ítem',
  prop_entrada: 'la entrada',
  prop_salida: 'la salida',
  prop_traspaso: 'el traspaso',
  prop_conteo: 'el conteo del depósito',
  prop_ajuste: 'el ajuste de',
  prop_incidente: 'el incidente de',
  prop_equipo: 'el equipo',
  prop_bitacora_equipo: 'el uso del equipo',
  prop_plan_tarea: 'la tarea de mantenimiento del equipo',
  prop_mantenimiento: 'el mantenimiento del equipo',
  prop_solicitud_mant: 'la solicitud de mantenimiento',
  prop_carga_combustible: 'la carga de combustible al equipo',
  lote: 'el lote',
  campana: 'la campaña',
  lote_campana: 'el cultivo del lote',
};

export function fraseAuditoria(accion: string, tabla: string, ref: string | null, datos?: unknown): string {
  const d = (datos && typeof datos === 'object' ? datos : {}) as Record<string, unknown>;
  const soloActivo = Object.keys(d).length === 1 && typeof (d.Activo ?? d.Activa) === 'boolean';
  let verbo = VERBO[accion] ?? accion;
  if (accion === 'EDITAR' && soloActivo) verbo = (d.Activo ?? d.Activa) ? 'Activó' : 'Desactivó';
  if (accion === 'CREAR' && tabla === 'prop_equipo') verbo = 'Habilitó';
  const entidad = ENTIDAD[tabla] ?? tabla;
  const base = accion === 'EDITAR' && tabla === 'lugar_personal' ? `Cambió ${entidad}` : `${verbo} ${entidad}`;
  return `${base} ${ref ?? ''}`.trim().slice(0, 240);
}
