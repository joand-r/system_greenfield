import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { movimientoService, Movimiento } from '../../services/activos/movimiento.service';
import { ModalDetalleMovimiento } from '../../components/activos/modals/ModalDetalleMovimiento';
import { TablaDatos, BotonFila, EstadoPill } from '../../components/ui/TablaDatos';
import { tonoEstadoActivo } from '../../utils/tonosEstado';
import { VscArrowSwap, VscAdd, VscEye, VscLocation } from 'react-icons/vsc';
import { comoErrorApp } from '../../utils/errores';

export const MovimientosPage: React.FC = () => {
  const toast = useToast();
  const { tienePermiso } = useAuth();

  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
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
    } catch (causa) {
      const err = comoErrorApp(causa);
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

  const formatearFecha = (fecha?: string) => {
    try {
      return new Date(fecha ?? '').toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      return fecha;
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscArrowSwap}
        titulo="Historial de Movimientos"
        descripcion="Auditoría y trazabilidad de transferencias de activos entre sedes o sucursales"
        regresarA="/admin/panel"
        meta={<>Total movimientos registrados: {movimientos.length}</>}
        acciones={
          tienePermiso('movimientos_registrar') ? (
            <Link to="/admin/movimientos/registrar" className="btn btn-md btn-primary">
              <VscAdd className="h-4 w-4" />
              <span>Nuevo movimiento</span>
            </Link>
          ) : undefined
        }
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <TablaDatos
        filas={movimientos}
        cargando={cargando}
        clave={(m) => m.id}
        busqueda={(m) =>
          `${m.activo_nombre ?? ''} ${m.activo_codigo ?? ''} ${m.responsable ?? ''} ${m.lugar_origen_nombre ?? ''} ${m.lugar_destino_nombre ?? ''}`
        }
        placeholder="Buscar por activo, código, responsable o lugar..."
        iconoVacio={VscArrowSwap}
        vacio="No se encontraron movimientos registrados"
        nombre="movimientos"
        colorFila={(m) => tonoEstadoActivo(m.estado)}
        columnas={[
          {
            titulo: 'Fecha',
            render: (m) => <span className="font-mono font-semibold">{formatearFecha(m.fecha_movimiento)}</span>,
          },
          {
            titulo: 'Activo',
            render: (m) => (
              <>
                <p className="font-bold">{m.activo_nombre}</p>
                <p className="font-mono text-[11px] text-primary dark:text-white/70">{m.activo_codigo}</p>
              </>
            ),
          },
          {
            titulo: 'Origen',
            render: (m) => (
              <span className="inline-flex items-center gap-1.5 text-body-color dark:text-body-color-dark">
                <VscLocation className="h-3.5 w-3.5 text-gray-400" />
                {m.lugar_origen_nombre || 'N/A'}
              </span>
            ),
          },
          {
            titulo: 'Destino',
            render: (m) => (
              <span className="inline-flex items-center gap-1.5 text-body-color dark:text-body-color-dark">
                <VscLocation className="h-3.5 w-3.5 text-primary" />
                {m.lugar_destino_nombre || 'N/A (Baja/Salida)'}
              </span>
            ),
          },
          {
            titulo: 'Responsable',
            render: (m) => <span className="font-medium">{m.responsable || 'Sin responsable'}</span>,
          },
          {
            titulo: 'Estado Resultante',
            render: (m) => <EstadoPill tono={tonoEstadoActivo(m.estado)}>{m.estado}</EstadoPill>,
          },
        ]}
        acciones={(m) => <BotonFila icono={VscEye} titulo="Ver Detalle" tono="info" onClick={() => verDetalle(m)} />}
      />

      <ModalDetalleMovimiento
        isOpen={modalDetalle}
        onClose={() => setModalDetalle(false)}
        movimiento={movimientoSeleccionado}
      />
    </div>
  );
};
