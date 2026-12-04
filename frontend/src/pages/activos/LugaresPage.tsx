import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import React, { useState, useEffect } from 'react';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { lugarService, Lugar, TipoLugar } from '../../services/activos/lugar.service';
import { lineaService } from '../../services/telefonia/linea.service';
import InfoModal from '../../components/ui/InfoModal';
import { ModalCrearEditarLugar, DatosLugar, datosLugarVacios, datosLugarAApi, lugarADatos } from '../../components/activos/modals/ModalCrearEditarLugar';
import { useModalState, useDataTable } from '../../hooks';
import { PaginationControl } from '../../components/ui/PaginationControl';
import { VscLocation, VscAdd, VscEdit, VscTrash } from 'react-icons/vsc';
import { SkeletonTabla } from '../../components/ui/Skeleton';

export const LugaresPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [error, setError] = useState('');

  // Modales gestionados con useModalState
  const modalEdicion = useModalState<Lugar>();
  const modalRegistro = useModalState();
  const modalInfo = useModalState();

  // Estados de formulario
  const [datosEdicion, setDatosEdicion] = useState<DatosLugar>(datosLugarVacios);
  const [datosRegistro, setDatosRegistro] = useState<DatosLugar>(datosLugarVacios);
  // Personal disponible para ser responsable de un center
  const [personal, setPersonal] = useState<{ id: number; nombre: string }[]>([]);

  const tiposLugar: { id: TipoLugar; nombre: string }[] = [
    { id: 'VIVIENDA', nombre: 'Vivienda' },
    { id: 'OFICINA', nombre: 'Oficina' },
    { id: 'ALMACEN', nombre: 'Almacén' },
    { id: 'CENTER', nombre: 'Center' },
    { id: 'PROPIEDAD', nombre: 'Propiedad' },
  ];

  const {
    searchTerm: busqueda,
    setSearchTerm: setBusqueda,
    paginatedData: lugaresPaginados,
    totalFiltered,
    pagination,
  } = useDataTable<Lugar>({
    data: lugares,
    searchFields: ['nombre', 'inicial'],
    pageSize: 10,
    filterFn: (lugar) => {
      if (filtroTipo && lugar.tipo !== filtroTipo) return false;
      return true;
    },
  });

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Lista de Lugares';
    cargarLugares();
    lineaService.getPersonal()
      .then((lista) => setPersonal((lista || []).filter((p) => p.estado === 'ACTIVO').map((p) => ({ id: p.id, nombre: p.nombre }))))
      .catch(() => setPersonal([]));
  }, []);

  const cargarLugares = async () => {
    setCargando(true);
    try {
      const data = await lugarService.getAll();
      setLugares(data || []);
    } catch (err: any) {
      console.error('Error al cargar lugares:', err);
      setError(err.message || 'Error al cargar los lugares');
      setLugares([]);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalEditar = (lugar: Lugar) => {
    setDatosEdicion(lugarADatos(lugar));
    modalEdicion.open(lugar);
  };

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosRegistro.tipo) {
      toast.error('Campo requerido', 'Debe seleccionar un tipo de lugar');
      return;
    }

    showLoading();
    try {
      await lugarService.create(datosLugarAApi(datosRegistro));

      toast.success('Lugar creado', 'El lugar se ha creado correctamente');
      modalRegistro.close();
      setDatosRegistro(datosLugarVacios);
      cargarLugares();
    } catch (err: any) {
      toast.error('Error al crear', err.message || 'No se pudo crear el lugar');
    } finally {
      hideLoading();
    }
  };

  const handleEditar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEdicion.data) return;

    if (!datosEdicion.tipo) {
      toast.error('Campo requerido', 'Debe seleccionar un tipo de lugar');
      return;
    }

    showLoading();
    try {
      await lugarService.update(modalEdicion.data.id, datosLugarAApi(datosEdicion));

      toast.success('Lugar actualizado', 'El lugar se ha actualizado correctamente');
      modalEdicion.close();
      cargarLugares();
    } catch (err: any) {
      toast.error('Error al actualizar', err.message || 'No se pudo actualizar el lugar');
    } finally {
      hideLoading();
    }
  };

  const getColorTipo = (tipo: TipoLugar) => {
    switch (tipo) {
      case 'OFICINA':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'ALMACEN':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      case 'VIVIENDA':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'CENTER':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      case 'PROPIEDAD':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscLocation}
        titulo="Lugares y Ubicaciones"
        descripcion="Gestiona las sedes, almacenes y propiedades donde operan los activos"
        regresarA="/admin/panel"
        meta={<>Total lugares: {totalFiltered}</>}
        acciones={
            <button
              onClick={() => modalRegistro.open()}
              className="btn btn-md btn-primary"
            >
              <VscAdd className="h-4 w-4" />
              <span>Nuevo Lugar</span>
            </button>
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Buscador */}
      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o inicial..." />

      {/* Filtros */}
      <div className="flex flex-col gap-3 tarjeta p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="campo campo-sm"
          >
            <option value="">Todos los tipos</option>
            {tiposLugar.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de Lugares */}
      <div className="overflow-hidden tarjeta">
        {cargando ? (
          <SkeletonTabla sinMarco filas={8} columnas={5} />
        ) : lugaresPaginados.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-body-color">
            <VscLocation className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">No se encontraron ubicaciones</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-6 py-4">Inicial</th>
                  <th className="px-6 py-4">Nombre de la Ubicación</th>
                  <th className="px-6 py-4">Tipo</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {lugaresPaginados.map((lugar) => (
                  <tr
                    key={lugar.id}
                    className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30"
                  >
                    <td className="px-6 py-4 font-mono font-bold text-primary dark:text-white">
                      <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs">
                        {lugar.inicial}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-black dark:text-white">
                      {lugar.nombre}
                      {lugar.tipo === 'CENTER' && (
                        <p className="mt-0.5 text-[11px] font-normal text-body-color">
                          {[lugar.zona, lugar.superficie_ha != null ? `${lugar.superficie_ha} ha` : null, lugar.suelo, lugar.responsable_nombre ? `Resp.: ${lugar.responsable_nombre}` : null]
                            .filter(Boolean)
                            .join(' · ') || 'Sin datos del center'}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-xl px-2.5 py-0.5 text-[11px] font-bold ${getColorTipo(
                          lugar.tipo as TipoLugar
                        )}`}
                      >
                        {lugar.tipo}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => abrirModalEditar(lugar)}
                          className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          title="Editar Lugar"
                        >
                          <VscEdit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => modalInfo.open()}
                          className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Eliminar Lugar"
                        >
                          <VscTrash className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paginación */}
      {!cargando && <PaginationControl pagination={pagination} totalItems={totalFiltered} />}

      {/* Modales */}
      <ModalCrearEditarLugar
        isOpen={modalRegistro.isOpen}
        onClose={modalRegistro.close}
        onSubmit={handleCrear}
        formData={datosRegistro}
        setFormData={setDatosRegistro}
        tiposLugar={tiposLugar}
        personal={personal}
        modoEdicion={false}
      />

      <ModalCrearEditarLugar
        isOpen={modalEdicion.isOpen}
        onClose={modalEdicion.close}
        onSubmit={handleEditar}
        formData={datosEdicion}
        setFormData={setDatosEdicion}
        tiposLugar={tiposLugar}
        personal={personal}
        modoEdicion={true}
        lugar={modalEdicion.data}
      />

      <InfoModal
        isOpen={modalInfo.isOpen}
        onClose={modalInfo.close}
        title="Acción no permitida"
        message="Por políticas de integridad referencial, las ubicaciones que tienen activos asignados o códigos correlativos generados no pueden ser eliminadas. Para desactivar un lugar, retira primero todos sus activos asociados."
      />
    </div>
  );
};
