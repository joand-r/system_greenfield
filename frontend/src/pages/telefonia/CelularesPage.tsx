import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  lineaService,
  CelularLinea,
  EstadoOperativoCelular,
  getNombreEstadoCelular,
  Telefonia,
} from '../../services/telefonia/linea.service';
import { marcaService, Marca } from '../../services/activos/marca.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import { TablaDatos, BotonFila, EstadoPill, BotonEliminar } from '../../components/ui/TablaDatos';
import { Pestanas } from '../../components/ui/Pestanas';
import { tonoEstadoCelular } from '../../utils/tonosEstado';
import { ModalDetalleCelular, ModalCambiarEstadoCelular, ModalDarBajaCelular } from '../../components/telefonia/modals';
import { VscDeviceMobile, VscEye, VscSync, VscAdd } from 'react-icons/vsc';
import { comoErrorApp } from '../../utils/errores';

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

  const [filtroEstado] = useState<EstadoOperativoCelular | ''>('');
  const [filtroMarca, setFiltroMarca] = useState<number | ''>('');
  const [filtroLugar, setFiltroLugar] = useState<number | ''>('');
  const [vistaTab, setVistaTab] = useState<'todos' | 'disponibles' | 'activos' | 'bajas'>('todos');

  const [modalDetalle, setModalDetalle] = useState(false);
  const [modalCambiarEstado, setModalCambiarEstado] = useState(false);
  const [modalBaja, setModalBaja] = useState(false);
  const [celularSeleccionado, setCelularSeleccionado] = useState<CelularLinea | null>(null);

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
    } catch (causa) {
      const err = comoErrorApp(causa);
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
    } catch (causa) {
      const err = comoErrorApp(causa);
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
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('Error al dar de baja', err.message || 'No se pudo dar de baja el celular');
    } finally {
      hideLoading();
    }
  };

  const celularesFiltrados = celulares.filter((cel) => {
    if (vistaTab === 'disponibles' && cel.estado_operativo !== 'DISPONIBLE') return false;
    if (vistaTab === 'activos' && cel.estado_operativo !== 'ACTIVO') return false;
    if (vistaTab === 'bajas' && cel.estado_operativo !== 'BAJA') return false;
    if (filtroEstado && cel.estado_operativo !== filtroEstado) return false;
    if (filtroMarca && cel.marca_id !== filtroMarca) return false;
    if (filtroLugar && cel.lugar_id !== filtroLugar) return false;
    return true;
  });

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscDeviceMobile}
        titulo="Inventario de Celulares"
        descripcion="Gestión técnica y estado operativo de teléfonos corporativos y asignaciones SIM"
        regresarA="/admin/lineas"
        meta={<>Total dispositivos: {celularesFiltrados.length}</>}
        acciones={
          tienePermiso('activos_registrar') ? (
            <Link to="/admin/activos/registrar" className="btn btn-md btn-primary">
              <VscAdd className="h-4 w-4" />
              <span>Nuevo celular</span>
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
        filas={celularesFiltrados}
        cargando={cargando}
        clave={(c) => c.id}
        busqueda={(c) =>
          [c.codigo, c.nombre, c.modelo, c.serie, c.imei_1, c.imei_2, c.personal_nombre, c.linea_numero]
            .filter(Boolean)
            .join(' ')
        }
        placeholder="Buscar IMEI, código, modelo..."
        iconoVacio={VscDeviceMobile}
        vacio="No se encontraron celulares para los filtros seleccionados"
        nombre="celulares"
        colorFila={(c) => tonoEstadoCelular(c.estado_operativo)}
        barra={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <Pestanas<'todos' | 'disponibles' | 'activos' | 'bajas'>
              valor={vistaTab}
              onCambio={setVistaTab}
              opciones={[
                { id: 'todos', label: 'Todos' },
                { id: 'disponibles', label: 'Disponibles' },
                { id: 'activos', label: 'En Servicio' },
                { id: 'bajas', label: 'De Baja' },
              ]}
            />
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar por marca"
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
                aria-label="Filtrar por ubicación"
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
        }
        columnas={[
          {
            titulo: 'Código',
            render: (c) => <span className="font-mono font-bold text-primary dark:text-white">{c.codigo}</span>,
          },
          {
            titulo: 'Dispositivo',
            render: (c) => (
              <>
                <p className="font-bold">{c.nombre}</p>
                <p className="text-[11px] text-body-color dark:text-body-color-dark">
                  {c.marca_nombre} • {c.modelo}
                </p>
              </>
            ),
          },
          {
            titulo: 'Hardware / IMEIs',
            render: (c) => (
              <span className="font-mono text-[11px] text-body-color dark:text-body-color-dark">
                <p>IMEI 1: {c.imei_1 || 'S/I'}</p>
                {c.imei_2 && <p className="text-primary dark:text-white/80">IMEI 2: {c.imei_2} (Dual SIM)</p>}
              </span>
            ),
          },
          {
            titulo: 'Ubicación',
            render: (c) => <span className="text-body-color dark:text-body-color-dark">{c.lugar_nombre || 'N/A'}</span>,
          },
          {
            titulo: 'Línea / Colaborador',
            render: (c) =>
              c.linea_numero ? (
                <div>
                  <p className="font-mono font-bold text-primary dark:text-white">#{c.linea_numero}</p>
                  <p className="text-[11px] text-body-color dark:text-body-color-dark">
                    {c.personal_nombre || 'Sin custodio'}
                  </p>
                </div>
              ) : (
                <span className="italic text-body-color dark:text-body-color-dark">Sin línea asignada</span>
              ),
          },
          {
            titulo: 'Estado',
            render: (c) => (
              <EstadoPill tono={tonoEstadoCelular(c.estado_operativo)}>
                {getNombreEstadoCelular(c.estado_operativo)}
              </EstadoPill>
            ),
          },
        ]}
        acciones={(c) => (
          <>
            <BotonFila icono={VscEye} titulo="Ficha Técnica" tono="info" onClick={() => abrirModalDetalle(c)} />
            {puedeRegistrar && (
              <BotonFila
                icono={VscSync}
                titulo="Cambiar Estado Operativo"
                tono="aviso"
                onClick={() => abrirModalCambiarEstado(c)}
              />
            )}
            {puedeRegistrar && c.estado_operativo !== 'BAJA' && (
              <BotonEliminar titulo="Dar de Baja Celular" onClick={() => abrirModalBaja(c)} />
            )}
          </>
        )}
      />

      <ModalDetalleCelular isOpen={modalDetalle} celular={celularSeleccionado} onClose={() => setModalDetalle(false)} />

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
