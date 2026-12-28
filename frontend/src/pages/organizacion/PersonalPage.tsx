import React, { useState, useEffect, useMemo } from 'react';
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { lineaService, Personal } from '@/services/telefonia/linea.service';
import InfoModal from '@/components/ui/InfoModal';
import { useModalState } from '@/hooks';
import { TablaDatos, EstadoPill } from '@/components/ui/TablaDatos';
import { VscOrganization } from 'react-icons/vsc';
import { Pestanas } from '../../components/ui/Pestanas';
import { InsigniaTipoPersonal } from '../../components/organizacion/InsigniaTipoPersonal';
import { ModalPersonal } from '../../components/personal/ModalPersonal';
import { useAuth } from '../../contexts/AuthContext';
import { ETIQUETA_TIPO_PLURAL, PERMISO_FAMILIA, tiposVisibles, type TipoPersonal } from '../../utils/tipoPersonal';

import { BotonNuevo } from '../../components/ui/Boton';
import { BotonEditar } from '../../components/ui/TablaDatos';
import { comoErrorApp } from '../../utils/errores';

export const PersonalPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const tiposAbiertos = tiposVisibles(tienePermiso(PERMISO_FAMILIA));
  const [filtroTipo, setFiltroTipo] = useState<TipoPersonal | 'TODOS'>('TODOS');

  const [personalList, setPersonalList] = useState<Personal[]>([]);
  const [filtroDepartamento, setFiltroDepartamento] = useState('');
  const [error, setError] = useState('');

  const [editando, setEditando] = useState<{ persona: Personal | null } | null>(null);
  const modalInfo = useModalState();

  const visibles = useMemo(
    () => personalList.filter((p) => tiposAbiertos.includes(p.tipo ?? 'GREENFIELD')),
    [personalList, tiposAbiertos],
  );

  const departamentos = useMemo(() => {
    const deps = new Set(visibles.map((p) => p.departamento).filter((d): d is string => !!d));
    return Array.from(deps);
  }, [visibles]);

  const personalFiltrado = visibles.filter(
    (p) =>
      (filtroTipo === 'TODOS' || (p.tipo ?? 'GREENFIELD') === filtroTipo) &&
      (!filtroDepartamento || p.departamento === filtroDepartamento),
  );

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Personal y Asignaciones';
    cargarPersonal();
  }, []);

  const cargarPersonal = async () => {
    setCargando(true);
    try {
      const data = await lineaService.getPersonal();
      setPersonalList(data || []);
    } catch (causa) {
      const err = comoErrorApp(causa);
      console.error('Error al cargar personal:', err);
      setError(err.message || 'Error al cargar la lista de personal');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscOrganization}
        titulo="Personal de la Empresa"
        descripcion="Colaboradores de la empresa: departamento, cargo y disponibilidad"
        regresarA="/admin/panel"
        acciones={<BotonNuevo onClick={() => setEditando({ persona: null })}>Nuevo colaborador</BotonNuevo>}
      />

      <div className="space-y-6">
        {error && (
          <div className=" rounded-xl bg-red-100 dark:bg-red-900/30 px-4 py-3">
            <p className="text-xs font-semibold text-red-800 dark:text-red-400">{error}</p>
          </div>
        )}

        <TablaDatos
          filas={personalFiltrado}
          cargando={cargando}
          clave={(p) => p.id}
          busqueda={(p) => `${p.nombre} ${p.departamento ?? ''} ${p.cargo ?? ''}`}
          placeholder="Buscar colaborador: nombre, cargo o departamento..."
          iconoVacio={VscOrganization}
          vacio="No se encontraron colaboradores registrados con los filtros seleccionados."
          nombre="colaboradores"
          colorFila={(p) => (p.estado === 'ACTIVO' ? 'ok' : 'neutro')}
          barra={
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <Pestanas<TipoPersonal | 'TODOS'>
                ariaLabel="Tipo de personal"
                valor={filtroTipo}
                onCambio={setFiltroTipo}
                opciones={[
                  { id: 'TODOS', label: 'Todos', cantidad: visibles.length },
                  ...tiposAbiertos.map((t) => ({
                    id: t,
                    label: ETIQUETA_TIPO_PLURAL[t],
                    cantidad: visibles.filter((p) => (p.tipo ?? 'GREENFIELD') === t).length,
                  })),
                ]}
              />
              <select
                value={filtroDepartamento}
                onChange={(e) => setFiltroDepartamento(e.target.value)}
                className="campo campo-sm"
                aria-label="Filtrar por departamento"
              >
                <option value="">Todos los departamentos</option>
                {departamentos.map((dep) => (
                  <option key={dep} value={dep}>
                    {dep}
                  </option>
                ))}
              </select>
            </div>
          }
          columnas={[
            { titulo: 'Nombre Completo', render: (p) => <span className="text-sm font-bold">{p.nombre}</span> },
            { titulo: 'Tipo', render: (p) => <InsigniaTipoPersonal tipo={p.tipo} /> },
            {
              titulo: 'Departamento',
              render: (p) => (
                <span className="font-semibold text-primary dark:text-white">{p.departamento ?? '—'}</span>
              ),
            },
            {
              titulo: 'Cargo / Puesto',
              render: (p) => <span className="text-body-color dark:text-gray-300">{p.cargo ?? '—'}</span>,
            },
            {
              titulo: 'Estado',
              render: (p) => (
                <EstadoPill tono={p.estado === 'ACTIVO' ? 'ok' : 'neutro'}>
                  {p.estado === 'ACTIVO' ? 'Disponible' : 'No disponible'}
                </EstadoPill>
              ),
            },
          ]}
          acciones={(p) => <BotonEditar titulo="Editar Personal" onClick={() => setEditando({ persona: p })} />}
        />
      </div>

      {editando && (
        <ModalPersonal
          persona={editando.persona}
          modo="gestion"
          tiposDisponibles={tiposAbiertos}
          tipoInicial={filtroTipo === 'TODOS' ? 'GREENFIELD' : filtroTipo}
          onClose={() => setEditando(null)}
          onCambio={cargarPersonal}
        />
      )}

      <InfoModal
        isOpen={modalInfo.isOpen}
        onClose={modalInfo.close}
        title="Acción Restringida"
        message="Por motivos de auditoría, no se pueden eliminar registros de colaboradores con historial."
      />
    </div>
  );
};

export default PersonalPage;
