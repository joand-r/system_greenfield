import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { movimientoService, Movimiento } from '../../services/activos/movimiento.service';
import { ModalDetalleMovimiento } from '../../components/activos/modals/ModalDetalleMovimiento';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import {
  VscArrowSwap,
  VscAdd,
  VscEye,
  VscLocation,
} from 'react-icons/vsc';
import { usePaginada } from '../../hooks/usePaginada';

export const MovimientosPage: React.FC = () => {
  const toast = useToast();
  const { tienePermiso } = useAuth();

  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [error, setError] = useState('');
  const [modalDetalle, setModalDetalle] = useState(false);
  const [movimientoSeleccionado, setMovimientoSeleccionado] = useState<Movimiento | null>(null);

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Historial de Movimientos';
    cargarMovimientos();
  }, []);

  const cargarMovimientos = async () => {
    setCargando(true);
    try {
      const data = await movimientoService.getAll();
      setMovimientos(data || []);
    } catch (err: any) {
      console.error('Error al cargar movimientos:', err);
      setError(err.message || 'Error al cargar los movimientos');
      toast.error('Error al cargar', err.message || 'No se pudieron cargar los movimientos');
      setMovimientos([]);
    } finally {
      setCargando(false);
    }
  };

  const verDetalle = (movimiento: Movimiento) => {
    setMovimientoSeleccionado(movimiento);
    setModalDetalle(true);
  };

  const formatearFecha = (fecha: string) => {
    try {
      return new Date(fecha).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      return fecha;
    }
  };

  const getColorEstado = (estado: string) => {
    switch (estado) {
      case 'DISPONIBLE':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-300 dark:border-blue-700';
      case 'ASIGNADO':
        return 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400 border border-teal-300 dark:border-teal-700';
      case 'DESUSO':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border border-yellow-300 dark:border-yellow-700';
      case 'BAJA':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border border-red-300 dark:border-red-700';
      case 'MANTENIMIENTO':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 border border-purple-300 dark:border-purple-700';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const movimientosFiltrados = useMemo(() => {
    return (movimientos || []).filter((mov) => {
      const q = busqueda.toLowerCase().trim();
      const coincideActivo =
        mov.activo_nombre?.toLowerCase().includes(q) ||
        mov.activo_codigo?.toLowerCase().includes(q);
      const coincideResponsable = mov.responsable?.toLowerCase().includes(q);
      const coincideOrigen = mov.lugar_origen_nombre?.toLowerCase().includes(q);
      const coincideDestino = mov.lugar_destino_nombre?.toLowerCase().includes(q);

      return coincideActivo || coincideResponsable || coincideOrigen || coincideDestino;
    });
  }, [movimientos, busqueda]);

  const pag = usePaginada(movimientosFiltrados, 10, 'movimientos');

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscArrowSwap}
        titulo="Historial de Movimientos"
        descripcion="Auditoría y trazabilidad de transferencias de activos entre sedes o sucursales"
        regresarA="/admin/panel"
        meta={<>Total movimientos registrados: {movimientosFiltrados.length}</>}
        acciones={tienePermiso('movimientos_registrar') ?
            <Link
              to="/admin/movimientos/registrar"
              className="btn btn-md btn-primary"
            >
              <VscAdd className="h-4 w-4" />
              <span>Registrar Movimiento</span>
            </Link>
            : undefined
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Buscador */}
      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar por activo, código, responsable o lugar..." />

      {/* Tabla de Movimientos */}
      <div className="overflow-hidden tarjeta">
        {cargando ? (
          <SkeletonTabla sinMarco filas={8} columnas={6} />
        ) : movimientosFiltrados.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-body-color">
            <VscArrowSwap className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">No se encontraron movimientos registrados</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-6 py-4">Fecha</th>
                  <th className="px-6 py-4">Activo</th>
                  <th className="px-6 py-4">Origen</th>
                  <th className="px-6 py-4">Destino</th>
                  <th className="px-6 py-4">Responsable</th>
                  <th className="px-6 py-4">Estado Resultante</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {pag.visibles.map((mov) => (
                  <tr
                    key={mov.id}
                    className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30"
                  >
                    <td className="px-6 py-4 font-mono font-semibold text-black dark:text-white">
                      {formatearFecha(mov.fecha_movimiento)}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-black dark:text-white">{mov.activo_nombre}</p>
                      <p className="font-mono text-[11px] text-primary">{mov.activo_codigo}</p>
                    </td>
                    <td className="px-6 py-4 text-body-color dark:text-body-color-dark">
                      <div className="flex items-center gap-1.5">
                        <VscLocation className="h-3.5 w-3.5 text-gray-400" />
                        <span>{mov.lugar_origen_nombre || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-body-color dark:text-body-color-dark">
                      <div className="flex items-center gap-1.5">
                        <VscLocation className="h-3.5 w-3.5 text-primary" />
                        <span>{mov.lugar_destino_nombre || 'N/A (Baja/Salida)'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-black dark:text-white">
                      {mov.responsable || 'Sin responsable'}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-xl px-2.5 py-0.5 text-[11px] font-bold ${getColorEstado(
                          mov.estado
                        )}`}
                      >
                        {mov.estado}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => verDetalle(mov)}
                        className="rounded-lg p-1.5 text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                        title="Ver Detalle"
                      >
                        <VscEye className="h-4 w-4" />
                      </button>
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

      {/* Modal Detalle Movimiento */}
      <ModalDetalleMovimiento
        isOpen={modalDetalle}
        onClose={() => setModalDetalle(false)}
        movimiento={movimientoSeleccionado}
      />
    </div>
  );
};
