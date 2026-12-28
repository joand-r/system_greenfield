import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { MODO_DEMO } from '../../config/env';
import { useAuth } from '../../contexts/AuthContext';
import {
  acciones,
  calcularStock,
  cargarEstado,
  costoPromedio,
  leerCarga,
  leerEstado,
  nombreLista,
  nombreOperador,
  nombrePersonal,
  stockDe,
  suscribir,
  valoresLista,
} from './store';
import type { ClaveLista, EstadoPropiedades, Propiedad } from '../../components/propiedades/types';

export const usePropiedades = () => {
  const e = useSyncExternalStore(suscribir, leerEstado, leerEstado);
  const carga = useSyncExternalStore(suscribir, leerCarga, leerCarga);
  const { tienePermiso, user } = useAuth();
  const usuarioId: number | null = user?.id ?? null;

  useEffect(() => {
    if (MODO_DEMO || carga.cargando) return;
    if (!carga.cargado || carga.usuarioId !== usuarioId) void cargarEstado(usuarioId);
  }, [usuarioId, carga.cargado, carga.usuarioId]);

  const stock = useMemo(() => calcularStock(e), [e]);
  const veTodas = tienePermiso('prop_todas');

  const visibles: Propiedad[] = useMemo(
    () => e.propiedades.filter((p) => veTodas || (e.miPersonalId != null && p.personalIds.includes(e.miPersonalId))),
    [e.propiedades, e.miPersonalId, veTodas],
  );
  const idsActivos = useMemo(() => {
    if (e.propiedadActiva !== 'todas' && visibles.some((p) => p.id === e.propiedadActiva)) return [e.propiedadActiva];
    return visibles.map((p) => p.id);
  }, [e.propiedadActiva, visibles]);

  const propiedadPorDefecto = useMemo(() => {
    if (idsActivos.length === 1) return String(idsActivos[0]);
    const mia = visibles.find((q) => e.miPersonalId != null && q.personalIds.includes(e.miPersonalId)) ?? visibles[0];
    return mia ? String(mia.id) : '';
  }, [idsActivos, visibles, e.miPersonalId]);

  const idsVisibles = useMemo(() => visibles.map((q) => q.id), [visibles]);
  const enVisibles = (propiedadId: number | undefined | null) =>
    propiedadId != null && idsVisibles.includes(propiedadId);
  const depositosVisibles = useMemo(
    () => e.depositos.filter((d) => idsVisibles.includes(d.propiedadId)),
    [e.depositos, idsVisibles],
  );

  const enAlcance = (propiedadId: number | undefined | null) => propiedadId != null && idsActivos.includes(propiedadId);
  const depositosAlcance = useMemo(
    () => e.depositos.filter((d) => idsActivos.includes(d.propiedadId)),
    [e.depositos, idsActivos],
  );

  return {
    e,
    a: acciones,
    yo: { id: usuarioId, nombre: user?.nombre ?? 'Yo' },
    listo: MODO_DEMO || (carga.cargado && carga.usuarioId === usuarioId),
    carga,
    recargar: () => cargarEstado(usuarioId),
    stock,
    visibles,
    idsActivos,
    propiedadPorDefecto,
    enAlcance,
    enVisibles,
    depositosAlcance,
    depositosVisibles,
    stockDe: (depositoId: number, itemId: number) => stockDe(stock, depositoId, itemId),
    costo: (itemId: number) => costoPromedio(e, itemId),
    lista: (id: number | null | undefined) => nombreLista(e, id),
    valores: (l: ClaveLista, soloActivos = true) => valoresLista(e, l, soloActivos),
    persona: (id: number | null | undefined) => nombrePersonal(e, id),
    operador: (id: number | null | undefined) => nombreOperador(e, id),
    operadoresDe: (propiedadId: number | null | undefined) =>
      e.personas.filter((x) => x.tipo === 'operador' && x.activo && x.propiedadId === propiedadId),
    propiedad: (id: number | null | undefined) => e.propiedades.find((p) => p.id === id)?.nombre ?? '—',
    puede: {
      registrar: tienePermiso('prop_inventario_registrar'),
      stock: tienePermiso('prop_control_stock'),
      costos: tienePermiso('prop_costos'),
      equiposRegistrar: tienePermiso('prop_equipos_registrar'),
      combustibleRegistrar: tienePermiso('prop_combustible_registrar'),
      lotesRegistrar: tienePermiso('prop_lotes_registrar'),
      config: tienePermiso('prop_config'),
      personal: tienePermiso('prop_personal'),
      encargados: tienePermiso('prop_encargados'),
      bitacora: tienePermiso('prop_bitacora'),
      reportes: tienePermiso('prop_reportes'),
      solicitudes: tienePermiso('prop_solicitudes'),
      aprobar: tienePermiso('prop_solicitudes_aprobar'),
    },
  };
};

export type DatosPropiedades = ReturnType<typeof usePropiedades>;
export type { EstadoPropiedades };
