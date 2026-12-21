import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { CampoBusqueda } from '../../../components/ui/CampoBusqueda';
import { SkeletonTarjetas } from '../../../components/ui/Skeleton';
import { MenuNuevoEvento } from '../../../components/vehiculos';
import { MenuReportes } from '../../../components/vehiculos/reportes';
import type { VehiculoControl } from '../../../components/vehiculos';
import { TabsBar, TarjetasGrid, buildItems, norm } from '../../../components/panel';
import type { PanelData, TabItem } from '../../../components/panel';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { useToast } from '../../../contexts/ToastContext';

/** Control Vehicular: todas las camionetas en una sola lista, filtrables por situación. Al elegir una se abre su actividad, solicitudes y reporte. */
export const ControlVehicularPage: React.FC = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [vehiculos, setVehiculos] = useState<VehiculoControl[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [tab, setTab] = useState('todos');

  useEffect(() => {
    document.title = 'Control Vehicular | Panel General';
  }, []);

  // Se cargan una vez y se refrescan cada minuto
  useEffect(() => {
    let vivo = true;
    const cargar = (primera: boolean) =>
      vehiculoService
        .buscarVehiculos('')
        .then((r) => vivo && setVehiculos(r))
        .catch((e) => vivo && primera && toast.error('Error', e.message || 'No se pudieron cargar los vehículos'))
        .finally(() => vivo && setCargando(false));
    cargar(true);
    const t = setInterval(() => cargar(false), 60000);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, []);

  const datos = useMemo(() => ({ vehiculos }) as unknown as PanelData, [vehiculos]);
  const todos = useMemo(() => buildItems('vehiculos', datos, { onVehiculo: (id) => navigate(`/admin/panel/vehiculos/control/${id}`) }), [datos, navigate]);

  const filtrados = useMemo(() => {
    const q = norm(busqueda.trim());
    return q ? todos.filter((i) => norm(i.texto).includes(q)) : todos;
  }, [todos, busqueda]);

  // Pestañas: por situación del vehículo (lo que está haciendo ahora)
  const tabs: TabItem[] = useMemo(() => {
    const n = (f: (i: (typeof filtrados)[number]) => boolean) => filtrados.filter(f).length;
    return [
      { key: 'todos', label: 'Todos', count: filtrados.length },
      { key: 'DISPONIBLE', label: 'Disponibles', count: n((i) => i.categoria === 'DISPONIBLE') },
      { key: 'ASIGNADO', label: 'Asignados', count: n((i) => i.categoria === 'ASIGNADO') },
      { key: 'EN_PRESTAMO', label: 'En préstamo', count: n((i) => i.categoria === 'EN_PRESTAMO') },
      { key: 'EN_TALLER', label: 'En taller', count: n((i) => i.categoria === 'EN_TALLER') },
      { key: 'SOLICITUDES', label: 'Con solicitudes', count: n((i) => !!i.aviso) },
      { key: 'ALERTAS', label: 'Con alertas', count: n((i) => !!i.alerta) },
    ];
  }, [filtrados]);

  // Lista general (sin separar por modelo ni tipo): solo se filtra por la pestaña de situación
  const lista = useMemo(() => {
    const cumple = (i: (typeof filtrados)[number]) => (tab === 'todos' ? true : tab === 'SOLICITUDES' ? !!i.aviso : tab === 'ALERTAS' ? !!i.alerta : i.categoria === tab);
    return filtrados.filter(cumple);
  }, [filtrados, tab]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <BotonRegresar a="/admin/panel" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
            <LiaTruckPickupSolid className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Control Vehicular</h1>
            <p className="text-xs text-body-color dark:text-body-color-dark">Elige una camioneta para ver su actividad, solicitudes y reporte</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <MenuReportes />
          <MenuNuevoEvento />
        </div>
      </div>

      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar vehículo por placa, nombre, tipo o responsable..." />

      <section className="overflow-hidden rounded-3xl border border-stroke bg-white shadow-two dark:border-white/5 dark:bg-[#2C2C2C]">
        <div className="pt-4">
          <TabsBar tabs={tabs} activa={tab} onChange={setTab} etiqueta="Situación" />
        </div>
        <div className="p-4 sm:p-6">
          {cargando ? (
            <SkeletonTarjetas cantidad={8} conImagen />
          ) : (
            <div>
              {lista.length > 0 && (
                <p className="mb-3 text-right text-xs font-semibold text-black/45 dark:text-white/40">
                  {lista.length} {lista.length === 1 ? 'vehículo' : 'vehículos'}
                </p>
              )}
              <TarjetasGrid items={lista} icono={LiaTruckPickupSolid} vacio={busqueda.trim() ? 'No hay resultados para tu búsqueda' : 'No hay vehículos en esta vista'} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default ControlVehicularPage;
