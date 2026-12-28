import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VscTools, VscListFlat, VscPass, VscWarning } from 'react-icons/vsc';
import { PaginaProp } from '../../components/propiedades/comunes';
import { ModalMantenimiento } from '../../components/propiedades/modales/ModalMantenimiento';
import { bs, cant, fechaCorta } from '../../components/propiedades/dominio/format';
import { resultadosDeMantenimiento } from '../../components/propiedades/equipos/plazosMantenimiento';
import { InsigniaResultado } from '../../components/propiedades/equipos/HistorialMantenimiento';
import { EstadoPill, TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import type { MantenimientoEquipo } from '../../components/propiedades/types';
import { BotonNuevo } from '../../components/ui/Boton';

type Filtro = 'todos' | 'preventivo' | 'correctivo';

export const MantenimientoPage: React.FC = () => {
  const p = usePropiedades();
  const navegar = useNavigate();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [modal, setModal] = useState(false);
  useEffect(() => {
    document.title = 'Mantenimiento | Propiedades';
  }, []);

  const equipos = p.e.equipos.filter((q) => p.enVisibles(q.propiedadId));
  const registros = useMemo(
    () =>
      p.e.mantenimientos
        .filter((m) => equipos.some((q) => q.id === m.equipoId))
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    [p.e, p.visibles],
  );
  const cuenta = (t: Filtro) => registros.filter((m) => t === 'todos' || m.tipo === t).length;
  const visibles = registros.filter((m) => filtro === 'todos' || m.tipo === filtro);
  const equipoDe = (m: MantenimientoEquipo) => equipos.find((q) => q.id === m.equipoId);
  const costoInsumos = (m: MantenimientoEquipo) => m.insumos.reduce((t, l) => t + l.cantidad * p.costo(l.itemId), 0);
  const tareasDe = (m: MantenimientoEquipo) =>
    m.tareaIds.map((id) => p.e.planTareas.find((t) => t.id === id)?.nombre).filter(Boolean) as string[];
  const insumosDe = (m: MantenimientoEquipo) =>
    m.insumos
      .map((l) => `${p.e.items.find((i) => i.id === l.itemId)?.nombre ?? 'Ítem'} ${cant(l.cantidad)}`)
      .join(', ');

  const columnas: Columna<MantenimientoEquipo>[] = [
    { titulo: 'Fecha', render: (m) => fechaCorta(m.fecha) },
    {
      titulo: 'Equipo',
      render: (m) => (
        <div>
          <p className="font-bold text-primary dark:text-white">{equipoDe(m)?.nombre}</p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">{equipoDe(m)?.codigo}</p>
        </div>
      ),
    },
    {
      titulo: 'Tipo',
      render: (m) => (
        <EstadoPill tono={m.tipo === 'correctivo' ? 'peligro' : 'ok'}>
          {m.tipo === 'correctivo' ? 'Correctivo' : 'Preventivo'}
        </EstadoPill>
      ),
    },
    {
      titulo: 'Trabajo',
      render: (m) => (
        <div className="space-y-0.5 text-xs">
          <p className="text-black dark:text-white">{m.descripcion || tareasDe(m).join(' · ') || '—'}</p>
          {m.insumos.length > 0 && (
            <p className="text-[11px] text-body-color dark:text-body-color-dark">Insumos: {insumosDe(m)}</p>
          )}
        </div>
      ),
    },
    {
      titulo: 'Resultado',
      render: (m) => {
        const q = equipoDe(m);
        const rs = q ? resultadosDeMantenimiento(p.e, q, m) : [];
        if (rs.length === 0) return <span className="text-body-color dark:text-body-color-dark">—</span>;
        return (
          <div className="space-y-1">
            {rs.map((x) => (
              <div key={x.nombre} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="text-black dark:text-white">{x.nombre}</span>
                <InsigniaResultado r={x.resultado} />
              </div>
            ))}
          </div>
        );
      },
    },
    { titulo: 'Taller', render: (m) => p.e.talleres.find((t) => t.id === m.tallerId)?.nombre ?? 'Propio' },
    ...(p.puede.costos
      ? [{ titulo: 'Costo', derecha: true, render: (m: MantenimientoEquipo) => <b>{bs(costoInsumos(m))}</b> }]
      : []),
  ];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Mantenimiento"
      descripcion="Los mantenimientos registrados."
      icono={VscTools}
      acciones={p.puede.equiposRegistrar && <BotonNuevo onClick={() => setModal(true)}>Nuevo mantenimiento</BotonNuevo>}
    >
      <TarjetasFiltro<Filtro>
        etiqueta="Filtrar"
        valor={filtro}
        onChange={setFiltro}
        opciones={[
          { valor: 'preventivo', titulo: 'Preventivos', icono: VscPass, tono: 'ok', cuenta: cuenta('preventivo') },
          {
            valor: 'correctivo',
            titulo: 'Correctivos',
            icono: VscWarning,
            tono: 'peligro',
            cuenta: cuenta('correctivo'),
          },
          { valor: 'todos', titulo: 'Todos', icono: VscListFlat, tono: 'primario', cuenta: cuenta('todos') },
        ]}
      />

      <TablaDatos
        filas={visibles}
        columnas={columnas}
        colorFila={(m) => (m.tipo === 'correctivo' ? 'peligro' : 'neutro')}
        clave={(m) => m.id}
        onFila={(m) => navegar(`/admin/propiedades/equipos/${m.equipoId}`)}
        busqueda={(m) =>
          `${equipoDe(m)?.nombre ?? ''} ${equipoDe(m)?.codigo ?? ''} ${tareasDe(m).join(' ')} ${m.descripcion}`
        }
        placeholder="Buscar equipo o trabajo..."
        nombre="mantenimientos"
        vacio={
          registros.length === 0
            ? 'Todavía no se ha registrado ningún mantenimiento.'
            : 'No hay mantenimientos de ese tipo.'
        }
      />

      {modal && <ModalMantenimiento onClose={() => setModal(false)} />}
    </PaginaProp>
  );
};

export default MantenimientoPage;
