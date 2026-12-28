import { Activo, getNombreEstadoActivo, getNombreTipoActivo } from '../../services/activos/activo.service';
import { getNombreEstadoLinea } from '../../services/telefonia/linea.service';
import { PanelData } from './usePanelData';
import { SegmentoKey, TarjetaItem, TabItem } from './panel.types';
import { claseEstado, claseEstadoSuperficie } from './segmentos';
import { SITUACION_VEHICULO } from '../vehiculos/tipos';

export const SIN_GRUPO = 'sin-grupo';

export const buildItems = (
  segmento: SegmentoKey,
  d: PanelData,
  opts?: { onActivo?: (a: Activo) => void; onVehiculo?: (id: string) => void },
): TarjetaItem[] => {
  if (segmento === 'activos') {
    return d.activos.map((a) => ({
      id: a.id,
      titulo: a.nombre,
      subtitulo: `${a.codigo}${a.placa ? ' · ' + a.placa : a.marca_nombre ? ' · ' + a.marca_nombre : ''}`,
      detalle: getNombreTipoActivo(a.tipo_activo),
      imagen: a.imagen,
      estado: a.estado ? getNombreEstadoActivo(a.estado) : undefined,
      estadoClase: claseEstado(a.estado),
      estadoClaseSuperficie: claseEstadoSuperficie(a.estado),
      grupo: a.lugar_id ? String(a.lugar_id) : SIN_GRUPO,
      texto: [
        a.nombre,
        a.codigo,
        a.placa,
        a.serie,
        a.marca_nombre,
        a.proveedor_nombre,
        a.lugar_nombre,
        getNombreTipoActivo(a.tipo_activo),
      ].join(' '),
      onClick: opts?.onActivo ? () => opts.onActivo!(a) : undefined,
    }));
  }
  if (segmento === 'lineas') {
    return d.lineas.map((l) => ({
      id: l.id,
      titulo: l.numero,
      subtitulo: `${l.plan_nombre || 'Sin plan'}${l.telefonia_nombre ? ' · ' + l.telefonia_nombre : ''}`,
      detalle: l.personal_nombre ? `Responsable: ${l.personal_nombre}` : 'Sin responsable',
      imagen: null,
      estado: getNombreEstadoLinea(l.estado),
      estadoClase: claseEstado(l.estado),
      estadoClaseSuperficie: claseEstadoSuperficie(l.estado),
      grupo: l.plan_id ? String(l.plan_id) : SIN_GRUPO,
      texto: [l.numero, l.plan_nombre, l.telefonia_nombre, l.personal_nombre, l.celular_codigo, l.celular_modelo].join(
        ' ',
      ),
    }));
  }
  if (segmento === 'vehiculos') {
    return d.vehiculos.map((v) => {
      const marca =
        v.situacion === 'EN_TALLER'
          ? 'BAJA'
          : v.situacion === 'DISPONIBLE'
            ? 'DISPONIBLE'
            : v.situacion === 'ASIGNADO'
              ? 'ASIGNADO'
              : 'PRESTAMO';
      return {
        id: v.id,
        titulo: v.placa || v.nombre || v.codigo,
        subtitulo: v.comercial_actual ? `Asignado: ${v.comercial_actual}` : 'Sin asignar',
        detalle: `${v.kilometraje_actual.toLocaleString('es-BO')} km`,
        imagen: v.imagen,
        estado: SITUACION_VEHICULO[v.situacion].label,
        estadoClase: claseEstado(marca),
        estadoClaseSuperficie: claseEstadoSuperficie(marca),
        aviso: v.solicitudes_abiertas || undefined,
        alerta: v.alertas?.length || undefined,
        categoria: v.situacion,
        grupo: v.tipo_vehiculo || SIN_GRUPO,
        texto: `${v.placa} ${v.nombre} ${v.codigo} ${v.modelo ?? ''} ${v.tipo_vehiculo ?? ''} ${v.comercial_actual ?? ''}`,
        onClick: opts?.onVehiculo ? () => opts.onVehiculo!(String(v.id)) : undefined,
      };
    });
  }
  return [];
};

export const buildGrupos = (segmento: SegmentoKey, d: PanelData): { key: string; label: string; extra?: string }[] => {
  if (segmento === 'lineas') {
    return d.planes.map((p) => ({
      key: String(p.id),
      label: p.nombre,
      extra: [p.telefonia_nombre, p.costo != null ? `Bs ${Number(p.costo).toFixed(0)}` : '']
        .filter(Boolean)
        .join(' · '),
    }));
  }
  if (segmento === 'vehiculos') {
    const tipos = Array.from(new Set(d.vehiculos.map((v) => v.tipo_vehiculo).filter(Boolean) as string[])).sort();
    return tipos.map((t) => ({ key: t, label: t }));
  }
  return d.lugares.map((l) => ({ key: String(l.id), label: l.nombre, extra: l.tipo ? String(l.tipo) : undefined }));
};

export const buildTabs = (
  grupos: { key: string; label: string }[],
  items: TarjetaItem[],
  ocultarVacios: boolean,
): TabItem[] => {
  const base = grupos.map((g) => ({
    key: g.key,
    label: g.label,
    count: items.filter((i) => i.grupo === g.key).length,
  }));
  const sin = items.filter((i) => i.grupo === SIN_GRUPO).length;
  if (sin) base.push({ key: SIN_GRUPO, label: 'Sin asignar', count: sin });
  return [{ key: 'todos', label: 'Todos', count: items.length }, ...base.filter((b) => !ocultarVacios || b.count > 0)];
};
