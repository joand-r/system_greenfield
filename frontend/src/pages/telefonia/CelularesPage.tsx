import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  lineaService,
  CelularLinea,
  EstadoOperativoCelular,
  getColorEstadoCelular,
  getNombreEstadoCelular,
  Telefonia,
} from '../../services/telefonia/linea.service';
import { marcaService, Marca } from '../../services/activos/marca.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import {
  ModalDetalleCelular,
  ModalCambiarEstadoCelular,
  ModalDarBajaCelular,
} from '../../components/telefonia/modals';
import {
  VscDeviceMobile,
  VscEye,
  VscSync,
  VscTrash,
  VscAdd,
} from 'react-icons/vsc';
import { usePaginada } from '../../hooks/usePaginada';

export const CelularesPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRegistrar = tienePermiso('celulares_registrar');

  const [celulares, setCelulares] = useState<CelularLinea[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [, setTelefonias] = useState<Telefonia[]>([]);
  const [error, setError] = useState('');

  // Filtros
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado] = useState<EstadoOperativoCelular | ''>('');
  const [filtroMarca, setFiltroMarca] = useState<number | ''>('');
  const [filtroLugar, setFiltroLugar] = useState<number | ''>('');
  const [vistaTab, setVistaTab] = useState<'todos' | 'disponibles' | 'activos' | 'bajas'>('todos');

  // Modales
  const [modalDetalle, setModalDetalle] = useState(false);
  const [modalCambiarEstado, setModalCambiarEstado] = useState(false);
  const [modalBaja, setModalBaja] = useState(false);
  const [celularSeleccionado, setCelularSeleccionado] = useState<CelularLinea | null>(null);

  // Form states
  const [estadoData, setEstadoData] = useState<{
    estado_operativo: EstadoOperativoCelular;
    accesorios: string;
    motivo: string;
  }>({
    estado_operativo: 'DISPONIBLE',
    accesorios: '',
    motivo: '',
  });

  const [bajaData, setBajaData] = useState<{
    fecha_baja: string;
    motivo_baja: string;
  }>({
    fecha_baja: new Date().toISOString().split('T')[0],
    motivo_baja: '',
  });

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Inventario de Celulares';
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [celularesData, marcasData, lugaresData, telefoniasData] = await Promise.all([
        lineaService.getCelulares(),
        marcaService.getAll(),
        lugarService.getAll(),
        lineaService.getTelefonias(),
      ]);

      setCelulares(celularesData || []);
      setMarcas(marcasData || []);
      setLugares(lugaresData || []);
      setTelefonias(telefoniasData || []);
    } catch (err: any) {
      console.error('Error al cargar datos:', err);
      setError(err.message || 'Error al cargar inventario de celulares');
    } finally {
      setCargando(false);
    }
  };

  const abrirModalDetalle = (cel: CelularLinea) => {
    setCelularSeleccionado(cel);
    setModalDetalle(true);
  };

  const abrirModalCambiarEstado = (cel: CelularLinea) => {
    setCelularSeleccionado(cel);
    setEstadoData({
      estado_operativo: cel.estado_operativo,
      accesorios: cel.accesorios || '',
      motivo: '',
    });
    setModalCambiarEstado(true);
  };

  const handleCambiarEstadoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!celularSeleccionado) return;

    showLoading();
    try {
      await lineaService.updateCelularEstado(celularSeleccionado.id, {
        estado_operativo: estadoData.estado_operativo,
        accesorios: estadoData.accesorios.trim() || undefined,
        motivo: estadoData.motivo.trim() || undefined,
      });

      toast.success('Estado actualizado', 'El estado del celular ha sido modificado con éxito');
      setModalCambiarEstado(false);
      cargarDatos();
    } catch (err: any) {
      toast.error('Error al actualizar', err.message || 'No se pudo actualizar el estado');
    } finally {
      hideLoading();
    }
  };

  const abrirModalBaja = (cel: CelularLinea) => {
    setCelularSeleccionado(cel);
    setBajaData({
      fecha_baja: new Date().toISOString().split('T')[0],
      motivo_baja: '',
    });
    setModalBaja(true);
  };

  const handleBajaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!celularSeleccionado) return;

    if (!bajaData.motivo_baja.trim()) {
      toast.error('Campo requerido', 'El motivo de la baja es obligatorio');
      return;
    }

    showLoading();
    try {
      await lineaService.darDeBajaCelular(celularSeleccionado.id, {
        fecha_baja: bajaData.fecha_baja || undefined,
        motivo_baja: bajaData.motivo_baja.trim(),
      });

      toast.success('Celular de baja', 'El equipo celular ha sido dado de baja');
      setModalBaja(false);
      cargarDatos();
    } catch (err: any) {
      toast.error('Error al dar de baja', err.message || 'No se pudo dar de baja el celular');
    } finally {
      hideLoading();
    }
  };

  const celularesFiltrados = useMemo(() => {
    return celulares.filter((cel) => {
      if (vistaTab === 'disponibles' && cel.estado_operativo !== 'DISPONIBLE') return false;
      if (vistaTab === 'activos' && cel.estado_operativo !== 'ACTIVO') return false;
      if (vistaTab === 'bajas' && cel.estado_operativo !== 'BAJA') return false;

      if (filtroEstado && cel.estado_operativo !== filtroEstado) return false;
      if (filtroMarca && cel.marca_id !== filtroMarca) return false;
      if (filtroLugar && cel.lugar_id !== filtroLugar) return false;

      if (busqueda.trim()) {
        const query = busqueda.toLowerCase().trim();
        const coincideCodigo = cel.codigo.toLowerCase().includes(query);
        const coincideNombre = cel.nombre.toLowerCase().includes(query);
        const coincideModelo = cel.modelo.toLowerCase().includes(query);
        const coincideSerie = cel.serie?.toLowerCase().includes(query);
        const coincideImei1 = cel.imei_1?.toLowerCase().includes(query);
        const coincideImei2 = cel.imei_2?.toLowerCase().includes(query);
        const coincidePersonal = cel.personal_nombre?.toLowerCase().includes(query);
        const coincideLinea = cel.linea_numero?.toLowerCase().includes(query);

        if (
          !coincideCodigo &&
          !coincideNombre &&
          !coincideModelo &&
          !coincideSerie &&
          !coincideImei1 &&
          !coincideImei2 &&
          !coincidePersonal &&
          !coincideLinea
        ) {
          return false;
        }
      }

      return true;
    });
  }, [celulares, vistaTab, filtroEstado, filtroMarca, filtroLugar, busqueda]);

  const pag = usePaginada(celularesFiltrados, 10, 'celulares');

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscDeviceMobile}
        titulo="Inventario de Celulares"
        descripcion="Gestión técnica y estado operativo de teléfonos corporativos y asignaciones SIM"
        regresarA="/admin/lineas"
        meta={<>Total dispositivos: {celularesFiltrados.length}</>}
        // Registrar un celular nuevo es registrar un activo
        acciones={tienePermiso('activos_registrar') ?
            <Link
              to="/admin/activos/registrar"
              className="btn btn-md btn-primary"
            >
              <VscAdd className="h-4 w-4" />
              <span>Registrar Nuevo Celular</span>
            </Link>
            : undefined
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}
      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar IMEI, código, modelo..." />


      {/* Tabs y Filtros */}
      <div className="flex flex-col gap-3 tarjeta p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-gray-light p-1 dark:bg-gray-dark">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'disponibles', label: 'Disponibles' },
            { id: 'activos', label: 'En Servicio' },
            { id: 'bajas', label: 'De Baja' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setVistaTab(tab.id as any)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                vistaTab === tab.id
                  ? 'bg-white text-primary shadow-sm dark:bg-dark dark:text-white'
                  : 'text-body-color hover:text-black dark:text-body-color-dark dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filtroMarca}
            onChange={(e) => setFiltroMarca(e.target.value ? parseInt(e.target.value) : '')}
            className="campo campo-sm"
          >
            <option value="">Todas las marcas</option>
            {marcas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </select>

          <select
            value={filtroLugar}
            onChange={(e) => setFiltroLugar(e.target.value ? parseInt(e.target.value) : '')}
            className="campo campo-sm"
          >
            <option value="">Todas las ubicaciones</option>
            {lugares.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de Celulares */}
      <div className="overflow-hidden tarjeta">
        {cargando ? (
          <SkeletonTabla sinMarco filas={8} columnas={7} />
        ) : celularesFiltrados.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-body-color">
            <VscDeviceMobile className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">No se encontraron celulares para los filtros seleccionados</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-6 py-4">Código</th>
                  <th className="px-6 py-4">Dispositivo</th>
                  <th className="px-6 py-4">Hardware / IMEIs</th>
                  <th className="px-6 py-4">Ubicación</th>
                  <th className="px-6 py-4">Línea / Colaborador</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {pag.visibles.map((cel) => (
                  <tr
                    key={cel.id}
                    className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30"
                  >
                    <td className="px-6 py-4 font-mono font-bold text-primary dark:text-white">
                      {cel.codigo}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-black dark:text-white">{cel.nombre}</p>
                      <p className="text-[11px] text-body-color dark:text-body-color-dark">
                        {cel.marca_nombre} • {cel.modelo}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-mono text-[11px] text-body-color dark:text-body-color-dark">
                      <p>IMEI 1: {cel.imei_1 || 'S/I'}</p>
                      {cel.imei_2 && <p className="text-primary">IMEI 2: {cel.imei_2} (Dual SIM)</p>}
                    </td>
                    <td className="px-6 py-4 text-body-color dark:text-body-color-dark">
                      {cel.lugar_nombre || 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      {cel.linea_numero ? (
                        <div>
                          <p className="font-mono font-bold text-primary">#{cel.linea_numero}</p>
                          <p className="text-[11px] text-body-color dark:text-body-color-dark">
                            {cel.personal_nombre || 'Sin custodio'}
                          </p>
                        </div>
                      ) : (
                        <span className="text-body-color dark:text-body-color-dark italic">
                          Sin línea asignada
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-xl px-2.5 py-0.5 text-[11px] font-bold border ${getColorEstadoCelular(
                          cel.estado_operativo
                        )}`}
                      >
                        {getNombreEstadoCelular(cel.estado_operativo)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => abrirModalDetalle(cel)}
                          className="rounded-lg p-1.5 text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          title="Ficha Técnica"
                        >
                          <VscEye className="h-4 w-4" />
                        </button>
                        {puedeRegistrar && <button
                          onClick={() => abrirModalCambiarEstado(cel)}
                          className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          title="Cambiar Estado Operativo"
                        >
                          <VscSync className="h-4 w-4" />
                        </button>}
                        {puedeRegistrar && cel.estado_operativo !== 'BAJA' && (
                          <button
                            onClick={() => abrirModalBaja(cel)}
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                            title="Dar de Baja Celular"
                          >
                            <VscTrash className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pag.pie}
          </>
        )}
      </div>

      {/* Modales de Celular */}
      <ModalDetalleCelular
        isOpen={modalDetalle}
        celular={celularSeleccionado}
        onClose={() => setModalDetalle(false)}
      />

      <ModalCambiarEstadoCelular
        isOpen={modalCambiarEstado}
        celular={celularSeleccionado}
        estadoData={estadoData}
        setEstadoData={setEstadoData}
        onSubmit={handleCambiarEstadoSubmit}
        onClose={() => setModalCambiarEstado(false)}
      />

      <ModalDarBajaCelular
        isOpen={modalBaja}
        celular={celularSeleccionado}
        bajaData={bajaData}
        setBajaData={setBajaData}
        onSubmit={handleBajaSubmit}
        guardando={false}
        onClose={() => setModalBaja(false)}
      />
    </div>
  );
};
