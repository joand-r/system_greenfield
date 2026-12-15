import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { MODO_DEMO } from '../../config/env';
import { useAuth } from '../../contexts/AuthContext';
import { acciones, calcularStock, cargarEstado, costoPromedio, leerCarga, leerEstado, nombreLista, nombrePersonal, stockDe, suscribir, valoresLista } from './store';
import type { ClaveLista, EstadoPropiedades, Propiedad } from '../../components/propiedades/types';

/**
 * Acceso de las pantallas a los datos de Propiedades.
 * Incluye el ALCANCE: quien tiene "Ver todas las propiedades" ve todas; el resto, solo aquellas donde está designado
 * (su ficha de Personal está en la propiedad).
 */
export const usePropiedades = () => {
  const e = useSyncExternalStore(suscribir, leerEstado, leerEstado);
  const carga = useSyncExternalStore(suscribir, leerCarga, leerCarga);
  const { tienePermiso, user } = useAuth();
  const usuarioId: number | null = (user as any)?.id ?? null;

  // Con servidor: se lee una vez por sesión (y otra vez si entra otro usuario)
  useEffect(() => {
    if (MODO_DEMO || carga.cargando) return;
    if (!carga.cargado || carga.usuarioId !== usuarioId) void cargarEstado(usuarioId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuarioId, carga.cargado, carga.usuarioId]);

  const stock = useMemo(() => calcularStock(e), [e]);
  const veTodas = tienePermiso('prop_todas');

  const visibles: Propiedad[] = useMemo(
    () => e.propiedades.filter((p) => veTodas || (e.miPersonalId != null && p.personalIds.includes(e.miPersonalId))),
    [e.propiedades, e.miPersonalId, veTodas],
  );
  /** Propiedades que se están mostrando (la elegida en la barra, o todas las visibles) */
  const idsActivos = useMemo(() => {
    if (e.propiedadActiva !== 'todas' && visibles.some((p) => p.id === e.propiedadActiva)) return [e.propiedadActiva];
    return visibles.map((p) => p.id);
  }, [e.propiedadActiva, visibles]);

  /** Propiedad que los formularios proponen: la elegida en la barra; si no, la primera donde el usuario está designado */
  const propiedadPorDefecto = useMemo(() => {
    if (idsActivos.length === 1) return String(idsActivos[0]);
    const mia = visibles.find((q) => e.miPersonalId != null && q.personalIds.includes(e.miPersonalId)) ?? visibles[0];
    return mia ? String(mia.id) : '';
  }, [idsActivos, visibles, e.miPersonalId]);

  /** Todo lo que el usuario puede ver, sin importar la propiedad elegida en la barra (para pantallas que filtran por depósito) */
  const idsVisibles = useMemo(() => visibles.map((q) => q.id), [visibles]);
  const enVisibles = (propiedadId: number | undefined | null) => propiedadId != null && idsVisibles.includes(propiedadId);
  const depositosVisibles = useMemo(() => e.depositos.filter((d) => idsVisibles.includes(d.propiedadId)), [e.depositos, idsVisibles]);

  const enAlcance = (propiedadId: number | undefined | null) => propiedadId != null && idsActivos.includes(propiedadId);
  const depositosAlcance = useMemo(() => e.depositos.filter((d) => idsActivos.includes(d.propiedadId)), [e.depositos, idsActivos]);

  return {
    e,
    a: acciones,
    /** Con servidor: false mientras se lee por primera vez (o si falló) */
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
    propiedad: (id: number | null | undefined) => e.propiedades.find((p) => p.id === id)?.nombre ?? '—',
    puede: {
      registrar: tienePermiso('prop_inventario_registrar'),
      costos: tienePermiso('prop_costos'),
      aprobar: tienePermiso('prop_pedidos_aprobar'),
      pedir: tienePermiso('prop_pedidos'),
      equiposRegistrar: tienePermiso('prop_equipos_registrar'),
      combustibleRegistrar: tienePermiso('prop_combustible_registrar'),
      lotesRegistrar: tienePermiso('prop_lotes_registrar'),
      config: tienePermiso('prop_config'),
    },
  };
};

export type DatosPropiedades = ReturnType<typeof usePropiedades>;
export type { EstadoPropiedades };
