import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscAdd, VscTools, VscWarning, VscPass, VscCalendar, VscHistory, VscListFlat } from 'react-icons/vsc';
import { PaginaProp } from '../../components/propiedades/comunes';
import { ModalMantenimiento } from '../../components/propiedades/ModalMantenimiento';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Insignia } from '../../components/ui/Insignia';
import { CuandoToca, EstadoTareaCelda, urgenciaTarea } from '../../components/propiedades/CuandoToca';
import { TablaDatos, type Columna, type TonoFila } from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { estadoTareas, type EstadoTarea } from '../../services/propiedades/store';
import { bs, fechaCorta } from '../../components/propiedades/format';
import type { Equipo, MantenimientoEquipo } from '../../components/propiedades/types';
import { Boton } from '../../components/ui/Boton';

type Vista = 'pendientes' | 'historial';
interface FilaTarea extends EstadoTarea {
  equipo: Equipo;
}

type FiltroTarea = 'todas' | 'vencida' | 'proxima' | 'sin_historial' | 'al_dia' | 'taller';
type FiltroHistorial = 'todos' | 'preventivo' | 'correctivo';
const TONO_TAREA: Record<EstadoTarea['estado'], TonoFila> = { vencida: 'peligro', proxima: 'aviso', sin_historial: 'neutro', al_dia: 'ok' };

const ORDEN: Record<EstadoTarea['estado'], number> = { vencida: 0, proxima: 1, sin_historial: 2, al_dia: 3 };

/** Mantenimiento de todos los equipos: qué toca hacer y el historial. Aquí se registra el mantenimiento. */
export const MantenimientoPage: React.FC = () => {
  const p = usePropiedades();
  const navegar = useNavigate();
  const [vista, setVista] = useState<Vista>('pendientes');
  const [filtro, setFiltro] = useState<FiltroTarea>('todas');
  const [filtroH, setFiltroH] = useState<FiltroHistorial>('todos');
  const [modal, setModal] = useState<{ equipoId?: number; tareaId?: number } | null>(null);
  useEffect(() => {
    document.title = 'Mantenimiento | Propiedades';
  }, []);

  const equipos = p.e.equipos.filter((q) => p.enVisibles(q.propiedadId) && q.estado !== 'baja');
  const tareas: FilaTarea[] = useMemo(
    () => equipos.flatMap((q) => estadoTareas(p.e, q).map((t) => ({ ...t, equipo: q }))).sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || urgenciaTarea(b, b.equipo.tipoMedidor) - urgenciaTarea(a, a.equipo.tipoMedidor)),
    [p.e, p.visibles],
  );
  const historial = p.e.mantenimientos.filter((m) => equipos.some((q) => q.id === m.equipoId)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  const cuenta = (e: EstadoTarea['estado']) => tareas.filter((t) => t.estado === e).length;
  const equiposDe = (e: EstadoTarea['estado']) => new Set(tareas.filter((t) => t.estado === e).map((t) => t.equipo.id)).size;
  const detalleEquipos = (n: number) => (n ? `en ${n} equipo${n === 1 ? '' : 's'}` : undefined);
  const enTaller = tareas.filter((t) => t.equipo.estado === 'mantenimiento').length;
  const equiposEnTaller = equipos.filter((q) => q.estado === 'mantenimiento').length;
  const tareasVisibles = tareas.filter((t) => filtro === 'todas' || (filtro === 'taller' ? t.equipo.estado === 'mantenimiento' : t.estado === filtro));
  const historialVisible = historial.filter((m) => filtroH === 'todos' || m.tipo === filtroH);
  const nombreEquipo = (id: number) => p.e.equipos.find((q) => q.id === id);
  const costoInsumos = (m: MantenimientoEquipo) => m.insumos.reduce((t, l) => t + l.cantidad * p.costo(l.itemId), 0);

  const colTareas: Columna<FilaTarea>[] = [
    { titulo: 'Equipo', render: (t) => (<div><p className="font-bold text-primary dark:text-white">{t.equipo.nombre}</p><p className="text-[11px] text-body-color dark:text-body-color-dark">{t.equipo.codigo}</p></div>) },
    { titulo: 'Tarea', render: (t) => t.tarea.nombre },
    { titulo: 'Cuándo toca', render: (t) => <CuandoToca tarea={t} tipoMedidor={t.equipo.tipoMedidor} /> },
    { titulo: 'Estado', render: (t) => <EstadoTareaCelda tarea={t} tipoMedidor={t.equipo.tipoMedidor} /> },
    {
      titulo: 'Acciones',
      derecha: true,
      render: (t) =>
        p.puede.equiposRegistrar ? (
          <Boton type="button" variante="soft" tamano="sm" onClick={() => setModal({ equipoId: t.equipo.id, tareaId: t.tarea.id })}>
            Registrar
          </Boton>
        ) : null,
    },
  ];

  const colHistorial: Columna<MantenimientoEquipo>[] = [
    { titulo: 'Fecha', render: (m) => fechaCorta(m.fecha) },
    { titulo: 'Equipo', render: (m) => (<div><p className="font-bold text-primary dark:text-white">{nombreEquipo(m.equipoId)?.nombre}</p><p className="text-[11px] text-body-color dark:text-body-color-dark">{nombreEquipo(m.equipoId)?.codigo}</p></div>) },
    { titulo: 'Tipo', render: (m) => <Insignia tono={m.tipo === 'correctivo' ? 'error' : 'ok'}>{m.tipo === 'correctivo' ? 'Correctivo' : 'Preventivo'}</Insignia> },
    { titulo: 'Trabajo', render: (m) => m.descripcion || '—' },
    { titulo: 'Taller', render: (m) => p.e.talleres.find((t) => t.id === m.tallerId)?.nombre ?? 'Propio' },
    ...(p.puede.costos ? [{ titulo: 'Costo', derecha: true, render: (m: MantenimientoEquipo) => <b>{bs(m.costoManoObra + costoInsumos(m))}</b> }] : []),
  ];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Mantenimiento"
      descripcion="Qué le toca a cada equipo y lo que ya se hizo."
      icono={VscTools}
      acciones={
        p.puede.equiposRegistrar && (
          <Boton type="button" onClick={() => setModal({})}>
            <VscAdd className="h-4 w-4" /> Registrar mantenimiento
          </Boton>
        )
      }
    >

      <SegmentedSwitch<Vista> value={vista} onChange={setVista} options={[{ value: 'pendientes', label: `Lo que toca (${tareas.length})` }, { value: 'historial', label: `Historial (${historial.length})` }]} />

      {vista === 'pendientes' ? (
        <TarjetasFiltro<FiltroTarea>
          etiqueta="Filtrar lo que toca"
          valor={filtro}
          onChange={setFiltro}
          opciones={[
            { valor: 'vencida', titulo: 'Vencidas', icono: VscWarning, tono: 'peligro', cuenta: cuenta('vencida'), detalle: detalleEquipos(equiposDe('vencida')) },
            { valor: 'proxima', titulo: 'Próximas', icono: VscCalendar, tono: 'aviso', cuenta: cuenta('proxima'), detalle: detalleEquipos(equiposDe('proxima')) },
            { valor: 'sin_historial', titulo: 'Sin historial', icono: VscHistory, tono: 'neutro', cuenta: cuenta('sin_historial') },
            { valor: 'al_dia', titulo: 'Al día', icono: VscPass, tono: 'ok', cuenta: cuenta('al_dia') },
            { valor: 'taller', titulo: 'En el taller', icono: VscTools, tono: 'info', cuenta: equiposEnTaller, detalle: enTaller ? `${enTaller} tarea${enTaller === 1 ? '' : 's'} pendiente${enTaller === 1 ? '' : 's'}` : undefined },
            { valor: 'todas', titulo: 'Todas las tareas', icono: VscListFlat, tono: 'primario', cuenta: tareas.length },
          ]}
        />
      ) : (
        <TarjetasFiltro<FiltroHistorial>
          etiqueta="Filtrar el historial"
          valor={filtroH}
          onChange={setFiltroH}
          opciones={[
            { valor: 'preventivo', titulo: 'Preventivos', icono: VscPass, tono: 'ok', cuenta: historial.filter((m) => m.tipo !== 'correctivo').length },
            { valor: 'correctivo', titulo: 'Correctivos', icono: VscTools, tono: 'peligro', cuenta: historial.filter((m) => m.tipo === 'correctivo').length },
            { valor: 'todos', titulo: 'Todo el historial', icono: VscListFlat, tono: 'primario', cuenta: historial.length },
          ]}
        />
      )}

      {vista === 'pendientes' ? (
        <TablaDatos filas={tareasVisibles} columnas={colTareas} colorFila={(t) => TONO_TAREA[t.estado]} clave={(t) => `${t.equipo.id}-${t.tarea.id}`} busqueda={(t) => `${t.equipo.nombre} ${t.equipo.codigo} ${t.tarea.nombre}`} placeholder="Buscar equipo o tarea..." nombre="tareas" vacio={tareas.length === 0 ? "Todavía no hay tareas en los planes de mantenimiento. Agrégalas en la hoja de vida de cada equipo." : "No hay tareas con ese filtro."} />
      ) : (
        <TablaDatos filas={historialVisible} columnas={colHistorial} colorFila={(m) => (m.tipo === 'correctivo' ? 'peligro' : 'ok')} clave={(m) => m.id} onFila={(m) => navegar(`/admin/propiedades/equipos/${m.equipoId}`)} busqueda={(m) => `${nombreEquipo(m.equipoId)?.nombre ?? ''} ${m.descripcion}`} placeholder="Buscar equipo o trabajo..." nombre="mantenimientos" vacio={historial.length === 0 ? "Todavía no hay mantenimientos registrados." : "No hay mantenimientos de ese tipo."} />
      )}

      {modal && <ModalMantenimiento equipoId={modal.equipoId} tareaId={modal.tareaId} onClose={() => setModal(null)} />}
    </PaginaProp>
  );
};

export default MantenimientoPage;
