import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscAdd, VscTools, VscWarning, VscPass } from 'react-icons/vsc';
import { PaginaProp, Kpi } from '../../components/propiedades/comunes';
import { ModalMantenimiento } from '../../components/propiedades/ModalMantenimiento';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Insignia } from '../../components/ui/Insignia';
import { CuandoToca, EstadoTareaCelda, urgenciaTarea } from '../../components/propiedades/CuandoToca';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { estadoTareas, type EstadoTarea } from '../../services/propiedades/store';
import { bs, fechaCorta } from '../../components/propiedades/format';
import type { Equipo, MantenimientoEquipo } from '../../components/propiedades/types';
import { Boton } from '../../components/ui/Boton';

type Vista = 'pendientes' | 'historial';
interface FilaTarea extends EstadoTarea {
  equipo: Equipo;
}

const ORDEN: Record<EstadoTarea['estado'], number> = { vencida: 0, proxima: 1, sin_historial: 2, al_dia: 3 };

/** Mantenimiento de todos los equipos: qué toca hacer y el historial. Aquí se registra el mantenimiento. */
export const MantenimientoPage: React.FC = () => {
  const p = usePropiedades();
  const navegar = useNavigate();
  const [vista, setVista] = useState<Vista>('pendientes');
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
  const vencidas = tareas.filter((t) => t.estado === 'vencida').length;
  const proximas = tareas.filter((t) => t.estado === 'proxima').length;
  const enTaller = equipos.filter((q) => q.estado === 'mantenimiento').length;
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
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi icono={VscWarning} etiqueta="Vencidas" valor={vencidas} tono={vencidas ? 'error' : 'normal'} />
        <Kpi icono={VscTools} etiqueta="Próximas" valor={proximas} tono={proximas ? 'aviso' : 'normal'} />
        <Kpi icono={VscPass} etiqueta="Equipos en mantenimiento" valor={enTaller} />
      </div>

      <SegmentedSwitch<Vista> value={vista} onChange={setVista} options={[{ value: 'pendientes', label: `Lo que toca (${tareas.length})` }, { value: 'historial', label: `Historial (${historial.length})` }]} />

      {vista === 'pendientes' ? (
        <TablaDatos filas={tareas} columnas={colTareas} clave={(t) => `${t.equipo.id}-${t.tarea.id}`} busqueda={(t) => `${t.equipo.nombre} ${t.equipo.codigo} ${t.tarea.nombre}`} placeholder="Buscar equipo o tarea..." nombre="tareas" vacio="Todavía no hay tareas en los planes de mantenimiento. Agrégalas en la hoja de vida de cada equipo." />
      ) : (
        <TablaDatos filas={historial} columnas={colHistorial} clave={(m) => m.id} onFila={(m) => navegar(`/admin/propiedades/equipos/${m.equipoId}`)} busqueda={(m) => `${nombreEquipo(m.equipoId)?.nombre ?? ''} ${m.descripcion}`} placeholder="Buscar equipo o trabajo..." nombre="mantenimientos" vacio="Todavía no hay mantenimientos registrados." />
      )}

      {modal && <ModalMantenimiento equipoId={modal.equipoId} tareaId={modal.tareaId} onClose={() => setModal(null)} />}
    </PaginaProp>
  );
};

export default MantenimientoPage;
