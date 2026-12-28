import React, { useState, useEffect } from 'react';
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from '@/contexts/LoadingContext';
import {
  lineaService,
  PlanTelefonia,
  Telefonia,
  EstadoPlan,
  getNombreEstadoPlan,
} from '@/services/telefonia/linea.service';
import InfoModal from '@/components/ui/InfoModal';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import { ModalCrearEditarPlan } from '@/components/telefonia/modals';
import { useModalState } from '@/hooks';
import { TablaDatos, EstadoPill } from '@/components/ui/TablaDatos';
import { VscChecklist } from 'react-icons/vsc';

import { BotonNuevo } from '../../components/ui/Boton';
import { BotonEditar } from '../../components/ui/TablaDatos';
import { comoErrorApp } from '../../utils/errores';

export const PlanesPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRegistrar = tienePermiso('lineas_registrar');

  const [planes, setPlanes] = useState<PlanTelefonia[]>([]);
  const [telefonias, setTelefonias] = useState<Telefonia[]>([]);
  const [filtroTelefonia, setFiltroTelefonia] = useState<number | ''>('');
  const [filtroEstado, setFiltroEstado] = useState<EstadoPlan | ''>('');
  const [error, setError] = useState('');

  const modalEdicion = useModalState<PlanTelefonia>();
  const modalRegistro = useModalState();
  const modalInfo = useModalState();

  const [datosEdicion, setDatosEdicion] = useState<{
    telefonia_id: string;
    nombre: string;
    costo: string;
    estado: EstadoPlan;
    descripcion: string;
  }>({
    telefonia_id: '',
    nombre: '',
    costo: '',
    estado: 'DISPONIBLE',
    descripcion: '',
  });

  const [datosRegistro, setDatosRegistro] = useState<{
    telefonia_id: string;
    nombre: string;
    costo: string;
    estado: EstadoPlan;
    descripcion: string;
  }>({
    telefonia_id: '',
    nombre: '',
    costo: '',
    estado: 'DISPONIBLE',
    descripcion: '',
  });

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Planes Telefónicos';
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [planesData, telefoniasData] = await Promise.all([lineaService.getPlanes(), lineaService.getTelefonias()]);
      setPlanes(planesData || []);
      setTelefonias(telefoniasData || []);
    } catch (causa) {
      const err = comoErrorApp(causa);
      console.error('Error al cargar planes:', err);
      setError(err.message || 'Error al cargar los planes');
    } finally {
      setCargando(false);
    }
  };

  const abrirModalRegistro = () => {
    setDatosRegistro({
      telefonia_id: telefonias.length > 0 ? String(telefonias[0].id) : '',
      nombre: '',
      costo: '',
      estado: 'DISPONIBLE',
      descripcion: '',
    });
    modalRegistro.open();
  };

  const abrirModalEdicion = (plan: PlanTelefonia) => {
    setDatosEdicion({
      telefonia_id: String(plan.telefonia_id),
      nombre: plan.nombre,
      costo: String(plan.costo),
      estado: plan.estado,
      descripcion: plan.descripcion || '',
    });
    modalEdicion.open(plan);
  };

  const handleRegistroSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosRegistro.telefonia_id || !datosRegistro.nombre.trim() || !datosRegistro.costo) {
      toast.error('Campos requeridos', 'Por favor completa la telefonía, nombre y costo del plan');
      return;
    }

    showLoading();
    try {
      await lineaService.createPlan({
        telefonia_id: parseInt(datosRegistro.telefonia_id),
        nombre: datosRegistro.nombre.trim(),
        costo: parseFloat(datosRegistro.costo),
        estado: datosRegistro.estado,
        descripcion: datosRegistro.descripcion.trim() || undefined,
      });
      toast.success('Plan registrado', 'El plan ha sido creado exitosamente');
      modalRegistro.close();
      cargarDatos();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('Error al crear plan', err.message || 'No se pudo crear el plan');
    } finally {
      hideLoading();
    }
  };

  const handleEdicionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEdicion.data) return;
    if (!datosEdicion.nombre.trim() || !datosEdicion.costo) {
      toast.error('Campos requeridos', 'El nombre y costo son obligatorios');
      return;
    }

    showLoading();
    try {
      await lineaService.updatePlan(modalEdicion.data.id, {
        telefonia_id: datosEdicion.telefonia_id ? parseInt(datosEdicion.telefonia_id) : undefined,
        nombre: datosEdicion.nombre.trim(),
        costo: parseFloat(datosEdicion.costo),
        estado: datosEdicion.estado,
        descripcion: datosEdicion.descripcion.trim() || undefined,
      });
      toast.success('Plan actualizado', 'Los cambios han sido guardados exitosamente');
      modalEdicion.close();
      cargarDatos();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('Error al actualizar', err.message || 'No se pudo actualizar el plan');
    } finally {
      hideLoading();
    }
  };

  const planesFiltrados = planes.filter((plan) => {
    if (filtroTelefonia && plan.telefonia_id !== Number(filtroTelefonia)) return false;
    if (filtroEstado && plan.estado !== filtroEstado) return false;
    return true;
  });

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscChecklist}
        titulo="Planes Telefónicos"
        descripcion="Administración de planes mensuales por telefonía, control de tarifas y estado de disponibilidad"
        regresarA="/admin/lineas"
        acciones={puedeRegistrar ? <BotonNuevo onClick={abrirModalRegistro}>Nuevo plan</BotonNuevo> : undefined}
      />

      <div className="space-y-6">
        {error && (
          <div className=" rounded-xl bg-red-100 dark:bg-red-900/30 px-4 py-3">
            <p className="text-xs font-semibold text-red-800 dark:text-red-400">{error}</p>
          </div>
        )}

        <div className=" grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="tarjeta p-5">
            <p className="text-[10px] font-semibold text-body-color dark:text-gray-400 uppercase tracking-wider">
              Total Planes
            </p>
            <p className="text-2xl font-bold text-primary">{planes.length}</p>
          </div>
          <div className="tarjeta p-5">
            <p className="text-[10px] font-semibold text-body-color dark:text-gray-400 uppercase tracking-wider">
              Planes Disponibles
            </p>
            <p className="text-2xl font-bold text-emerald-600">
              {planes.filter((p) => p.estado === 'DISPONIBLE').length}
            </p>
          </div>
          <div className="tarjeta p-5">
            <p className="text-[10px] font-semibold text-body-color dark:text-gray-400 uppercase tracking-wider">
              Planes No Disponibles (Históricos)
            </p>
            <p className="text-2xl font-bold text-zinc-500">
              {planes.filter((p) => p.estado === 'NO_DISPONIBLE').length}
            </p>
          </div>
        </div>
        <TablaDatos
          filas={planesFiltrados}
          cargando={cargando}
          clave={(pl) => pl.id}
          busqueda={(pl) => `${pl.nombre} ${pl.telefonia_nombre ?? ''} ${pl.descripcion ?? ''}`}
          placeholder="Buscar plan: ej. EMPRESARIAL 100..."
          iconoVacio={VscChecklist}
          vacio="No se encontraron planes registrados con los filtros seleccionados."
          nombre="planes"
          colorFila={(pl) => (pl.estado === 'DISPONIBLE' ? 'ok' : 'neutro')}
          barra={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filtroTelefonia}
                onChange={(e) => setFiltroTelefonia(e.target.value ? Number(e.target.value) : '')}
                className="campo campo-sm"
                aria-label="Filtrar por telefonía"
              >
                <option value="">Todas las telefonías</option>
                {telefonias.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value as EstadoPlan | '')}
                className="campo campo-sm"
                aria-label="Filtrar por estado"
              >
                <option value="">Todos los estados</option>
                <option value="DISPONIBLE">Disponible</option>
                <option value="NO_DISPONIBLE">No Disponible</option>
              </select>
            </div>
          }
          columnas={[
            {
              titulo: 'Telefonía',
              render: (pl) => (
                <span className="inline-flex items-center rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary dark:text-white">
                  {pl.telefonia_nombre || 'N/A'}
                </span>
              ),
            },
            {
              titulo: 'Nombre del Plan',
              render: (pl) => (
                <>
                  <span className="text-sm font-bold">{pl.nombre}</span>
                  {pl.descripcion && (
                    <p className="mt-0.5 text-[10px] font-normal text-body-color dark:text-gray-400">
                      {pl.descripcion}
                    </p>
                  )}
                </>
              ),
            },
            {
              titulo: 'Costo Mensual',
              derecha: true,
              render: (pl) => (
                <span className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  Bs. {parseFloat(String(pl.costo)).toFixed(2)}
                </span>
              ),
            },
            {
              titulo: 'Líneas Asignadas',
              derecha: true,
              render: (pl) => <span className="font-bold">{pl.total_lineas || 0}</span>,
            },
            {
              titulo: 'Estado',
              render: (pl) => (
                <EstadoPill tono={pl.estado === 'DISPONIBLE' ? 'ok' : 'neutro'}>
                  {getNombreEstadoPlan(pl.estado)}
                </EstadoPill>
              ),
            },
          ]}
          acciones={
            puedeRegistrar
              ? (pl) => <BotonEditar titulo="Editar Plan" onClick={() => abrirModalEdicion(pl)} />
              : undefined
          }
        />
      </div>

      <ModalCrearEditarPlan
        isOpen={modalRegistro.isOpen}
        modoEdicion={false}
        telefonias={telefonias}
        formData={datosRegistro}
        setFormData={setDatosRegistro}
        onSubmit={handleRegistroSubmit}
        onClose={modalRegistro.close}
      />

      <ModalCrearEditarPlan
        isOpen={modalEdicion.isOpen}
        modoEdicion={true}
        planSeleccionado={modalEdicion.data}
        telefonias={telefonias}
        formData={datosEdicion}
        setFormData={setDatosEdicion}
        onSubmit={handleEdicionSubmit}
        onClose={modalEdicion.close}
      />

      <InfoModal
        isOpen={modalInfo.isOpen}
        onClose={modalInfo.close}
        title="Acción Restringida"
        message="Para eliminar un plan no debe tener líneas telefónicas asignadas."
      />
    </div>
  );
};

export default PlanesPage;
