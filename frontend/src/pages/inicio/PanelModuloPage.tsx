import { BotonRegresar } from '@/components/ui/BotonRegresar';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { VscArrowRight, VscSearch, VscSettingsGear } from 'react-icons/vsc';
import { Activo, activoService } from '../../services/activos/activo.service';
import { ModalDetalleActivo } from '../../components/activos/modals/ModalDetalleActivo';
import { SkeletonTarjetas } from '../../components/ui/Skeleton';
import {
  SIN_GRUPO,
  buildGrupos,
  buildItems,
  buildTabs,
  getSegmento,
  norm,
  usePanelData,
  TabsBar,
  TarjetasGrid,
} from '../../components/panel';

const PLACEHOLDERS: Record<string, string> = {
  activos: 'Buscar activo por código, nombre, serie, marca...',
  lineas: 'Buscar línea por número, plan, telefonía o responsable...',
  vehiculos: 'Buscar vehículo por placa o nombre...',
};

interface PanelModuloPageProps {
  modulo?: string;
  regresarA?: string;
}

export const PanelModuloPage: React.FC<PanelModuloPageProps> = ({ modulo: moduloFijo, regresarA = '/admin/panel' }) => {
  const { modulo: moduloRuta } = useParams();
  const navigate = useNavigate();
  const seg = getSegmento(moduloFijo ?? moduloRuta);
  const datos = usePanelData(seg && seg.key !== 'trials' ? seg.key : undefined);

  const [busqueda, setBusqueda] = useState('');
  const [tab, setTab] = useState('todos');
  const [detalle, setDetalle] = useState<Activo | null>(null);

  useEffect(() => {
    if (seg) document.title = moduloFijo ? `Panel de ${seg.titulo.toLowerCase()}` : `${seg.titulo} | Panel General`;
  }, [seg, moduloFijo]);

  const abrirDetalle = async (a: Activo) => {
    setDetalle(a);
    try {
      setDetalle(await activoService.getById(a.id));
    } catch {}
  };

  const key = seg?.key ?? 'activos';
  const todos = useMemo(() => buildItems(key, datos, { onActivo: abrirDetalle }), [key, datos]);
  const grupos = useMemo(() => buildGrupos(key, datos), [key, datos]);

  const filtrados = useMemo(() => {
    const q = norm(busqueda.trim());
    return q ? todos.filter((i) => norm(i.texto).includes(q)) : todos;
  }, [todos, busqueda]);

  const tabs = useMemo(() => buildTabs(grupos, filtrados, !!busqueda.trim()), [grupos, filtrados, busqueda]);

  useEffect(() => {
    if (!tabs.some((t) => t.key === tab)) setTab('todos');
  }, [tabs, tab]);

  if (!seg) return <Navigate to="/admin/panel" replace />;
  const Icono = seg.icono;
  const compactoSeg = seg.key === 'lineas';

  const secciones = [
    ...grupos.map((g) => ({ key: g.key, titulo: g.label, extra: g.extra })),
    { key: SIN_GRUPO, titulo: 'Sin asignar', extra: undefined as string | undefined },
  ]
    .filter((s) => tab === 'todos' || s.key === tab)
    .map((s) => ({ ...s, items: filtrados.filter((i) => i.grupo === s.key) }))
    .filter((s) => s.items.length > 0);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <BotonRegresar a={regresarA} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
            <Icono className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">{seg.titulo}</h1>
            <p className="text-xs text-body-color dark:text-body-color-dark">{seg.descripcion}</p>
          </div>
        </div>

        {seg.rutaGestion ? (
          <Link to={seg.rutaGestion} className="btn btn-md btn-primary">
            <VscSettingsGear className="h-4 w-4" />
            Gestionar
            <VscArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-stroke px-5 py-2.5 text-sm font-bold text-body-color opacity-70 dark:border-stroke-dark dark:text-body-color-dark">
            <VscSettingsGear className="h-4 w-4" />
            Gestionar · Próximamente
          </span>
        )}
      </div>

      {seg.key !== 'vehiculos' && (
        <div className="relative">
          <VscSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-lg text-body-color dark:text-body-color-dark" />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder={PLACEHOLDERS[seg.key]}
            aria-label={PLACEHOLDERS[seg.key]}
            className="h-12 w-full rounded-full border border-stroke bg-white pl-12 pr-5 text-sm font-medium text-black placeholder-body-color shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-stroke-dark dark:bg-dark dark:text-white dark:focus:border-white/40 dark:focus:ring-white/10"
          />
        </div>
      )}

      {datos.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {datos.error}
        </p>
      )}

      <section className="overflow-hidden rounded-3xl border border-stroke bg-white shadow-two dark:border-white/5 dark:bg-[#2C2C2C]">
        <div className="pt-4">
          <TabsBar tabs={tabs} activa={tab} onChange={setTab} etiqueta={seg.agrupaPor} />
        </div>

        <div className="space-y-8 p-4 sm:p-6">
          {datos.cargando ? (
            <SkeletonTarjetas cantidad={8} conImagen={!compactoSeg} />
          ) : secciones.length === 0 ? (
            <TarjetasGrid
              items={[]}
              icono={Icono}
              vacio={busqueda.trim() ? 'No hay resultados para tu búsqueda' : 'Aún no hay registros en esta sección'}
            />
          ) : (
            secciones.map((s) => (
              <div key={s.key}>
                <div className="mb-3 flex items-baseline gap-3">
                  <h3 className="font-titulo text-base font-bold text-black dark:text-white">{s.titulo}</h3>
                  {s.extra && <span className="text-xs text-black/45 dark:text-white/40">{s.extra}</span>}
                  <span className="ml-auto text-xs font-semibold text-black/45 dark:text-white/40">
                    {s.items.length} {s.items.length === 1 ? 'registro' : 'registros'}
                  </span>
                </div>
                <TarjetasGrid items={s.items} icono={Icono} compacto={seg.key === 'lineas'} vacio="" />
              </div>
            ))
          )}
        </div>
      </section>

      <ModalDetalleActivo
        isOpen={!!detalle}
        onClose={() => setDetalle(null)}
        activo={detalle}
        onEditar={() => navigate('/admin/activos')}
      />
    </div>
  );
};

export default PanelModuloPage;
