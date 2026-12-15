import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import React, { useState, useEffect } from "react";
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from "@/contexts/LoadingContext";
import {
  lineaService,
  PlanTelefonia,
  Telefonia,
  EstadoPlan,
  getColorEstadoPlan,
  getNombreEstadoPlan,
} from "@/services/telefonia/linea.service";
import InfoModal from "@/components/ui/InfoModal";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  ModalCrearEditarPlan,
} from "@/components/telefonia/modals";
import { useModalState, useDataTable } from "@/hooks";
import { PaginationControl } from "@/components/ui/PaginationControl";
import { VscAdd, VscEdit, VscChecklist } from "react-icons/vsc";
import { SkeletonTabla } from '../../components/ui/Skeleton';

export const PlanesPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRegistrar = tienePermiso('lineas_registrar');

  const [planes, setPlanes] = useState<PlanTelefonia[]>([]);
  const [telefonias, setTelefonias] = useState<Telefonia[]>([]);
  const [filtroTelefonia, setFiltroTelefonia] = useState<number | "">("");
  const [filtroEstado, setFiltroEstado] = useState<EstadoPlan | "">("");
  const [error, setError] = useState("");

  // Modales
  const modalEdicion = useModalState<PlanTelefonia>();
  const modalRegistro = useModalState();
  const modalInfo = useModalState();

  // Estados de formularios
  const [datosEdicion, setDatosEdicion] = useState<{
    telefonia_id: string;
    nombre: string;
    costo: string;
    estado: EstadoPlan;
    descripcion: string;
  }>({
    telefonia_id: "",
    nombre: "",
    costo: "",
    estado: "DISPONIBLE",
    descripcion: "",
  });

  const [datosRegistro, setDatosRegistro] = useState<{
    telefonia_id: string;
    nombre: string;
    costo: string;
    estado: EstadoPlan;
    descripcion: string;
  }>({
    telefonia_id: "",
    nombre: "",
    costo: "",
    estado: "DISPONIBLE",
    descripcion: "",
  });

  // Hook DataTable para búsqueda con debounce, filtrado y paginación
  const {
    searchTerm: busqueda,
    setSearchTerm: setBusqueda,
    paginatedData: planesPaginados,
    totalFiltered,
    pagination,
  } = useDataTable<PlanTelefonia>({
    data: planes,
    searchFields: ["nombre", "telefonia_nombre", "descripcion"],
    pageSize: 10,
    filterFn: (plan) => {
      if (filtroTelefonia && plan.telefonia_id !== Number(filtroTelefonia)) return false;
      if (filtroEstado && plan.estado !== filtroEstado) return false;
      return true;
    },
  });

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = "Planes Telefónicos";
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [planesData, telefoniasData] = await Promise.all([
        lineaService.getPlanes(),
        lineaService.getTelefonias(),
      ]);
      setPlanes(planesData || []);
      setTelefonias(telefoniasData || []);
    } catch (err: any) {
      console.error("Error al cargar planes:", err);
      setError(err.message || "Error al cargar los planes");
    } finally {
      setCargando(false);
    }
  };

  const abrirModalRegistro = () => {
    setDatosRegistro({
      telefonia_id: telefonias.length > 0 ? String(telefonias[0].id) : "",
      nombre: "",
      costo: "",
      estado: "DISPONIBLE",
      descripcion: "",
    });
    modalRegistro.open();
  };

  const abrirModalEdicion = (plan: PlanTelefonia) => {
    setDatosEdicion({
      telefonia_id: String(plan.telefonia_id),
      nombre: plan.nombre,
      costo: String(plan.costo),
      estado: plan.estado,
      descripcion: plan.descripcion || "",
    });
    modalEdicion.open(plan);
  };

  const handleRegistroSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosRegistro.telefonia_id || !datosRegistro.nombre.trim() || !datosRegistro.costo) {
      toast.error("Campos requeridos", "Por favor completa la telefonía, nombre y costo del plan");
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
      toast.success("Plan registrado", "El plan ha sido creado exitosamente");
      modalRegistro.close();
      cargarDatos();
    } catch (err: any) {
      toast.error("Error al crear plan", err.message || "No se pudo crear el plan");
    } finally {
      hideLoading();
    }
  };

  const handleEdicionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEdicion.data) return;
    if (!datosEdicion.nombre.trim() || !datosEdicion.costo) {
      toast.error("Campos requeridos", "El nombre y costo son obligatorios");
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
      toast.success("Plan actualizado", "Los cambios han sido guardados exitosamente");
      modalEdicion.close();
      cargarDatos();
    } catch (err: any) {
      toast.error("Error al actualizar", err.message || "No se pudo actualizar el plan");
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscChecklist} titulo="Planes Telefónicos" descripcion="Administración de planes mensuales por telefonía, control de tarifas y estado de disponibilidad" regresarA="/admin/lineas" acciones={puedeRegistrar ? <button onClick={abrirModalRegistro} className="btn btn-md btn-primary"><VscAdd className="h-4 w-4" />Nuevo Plan</button> : undefined} />

      <div className="space-y-6">
          {error && (
            <div className=" rounded-xl bg-red-100 dark:bg-red-900/30 px-4 py-3">
              <p className="text-xs font-semibold text-red-800 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Estadísticas de Planes */}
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
                {planes.filter((p) => p.estado === "DISPONIBLE").length}
              </p>
            </div>
            <div className="tarjeta p-5">
              <p className="text-[10px] font-semibold text-body-color dark:text-gray-400 uppercase tracking-wider">
                Planes No Disponibles (Históricos)
              </p>
              <p className="text-2xl font-bold text-zinc-500">
                {planes.filter((p) => p.estado === "NO_DISPONIBLE").length}
              </p>
            </div>
          </div>
          <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar plan: ej. EMPRESARIAL 100..." />


          {/* Filtros y Acción */}
          <div className="tarjeta p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">

              <div>
                <label className="mb-2 block text-xs font-bold text-black dark:text-white">
                  Filtrar por telefonía
                </label>
                <select
                  value={filtroTelefonia}
                  onChange={(e) => setFiltroTelefonia(e.target.value ? Number(e.target.value) : "")}
                  className="campo"
                >
                  <option value="">Todas las telefonías</option>
                  {telefonias.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-black dark:text-white">
                  Filtrar por estado
                </label>
                <select
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value as EstadoPlan | "")}
                  className="campo"
                >
                  <option value="">Todos los estados</option>
                  <option value="DISPONIBLE">Disponible</option>
                  <option value="NO_DISPONIBLE">No Disponible</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tabla de Planes */}
          <div className="tarjeta overflow-hidden">
            {cargando ? (
              <SkeletonTabla sinMarco filas={8} columnas={6} />
            ) : (
              <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      Telefonía
                    </th>
                    <th className="px-6 py-4 text-left">
                      Nombre del Plan
                    </th>
                    <th className="px-6 py-4 text-right">
                      Costo Mensual
                    </th>
                    <th className="px-6 py-4 text-center">
                      Líneas Asignadas
                    </th>
                    <th className="px-6 py-4 text-center">
                      Estado
                    </th>
                    <th className="px-6 py-4 text-center">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                  {planesPaginados.length > 0 ? (
                    planesPaginados.map((plan) => (
                      <tr
                        key={plan.id}
                        className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <td className="px-6 py-4 font-bold text-black dark:text-white">
                          <span className="inline-flex items-center rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                            {plan.telefonia_nombre || "N/A"}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-bold text-black dark:text-white text-sm">
                          {plan.nombre}
                          {plan.descripcion && (
                            <p className="text-[10px] font-normal text-body-color dark:text-gray-400 mt-0.5">
                              {plan.descripcion}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                          Bs. {parseFloat(String(plan.costo)).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-center font-bold text-black dark:text-white">
                          {plan.total_lineas || 0}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold border ${getColorEstadoPlan(
                              plan.estado
                            )}`}
                          >
                            {getNombreEstadoPlan(plan.estado)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-3">
                            {puedeRegistrar && <button
                              onClick={() => abrirModalEdicion(plan)}
                              className="group relative inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700 transition-all text-white shadow-sm hover:shadow-md cursor-pointer"
                              title="Editar Plan"
                            >
                              <VscEdit className="w-4 h-4 text-white" />
                            </button>}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                        No se encontraron planes registrados con los filtros seleccionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            )}

            {/* Paginación */}
            {!cargando && <PaginationControl
              pagination={pagination}
              totalItems={totalFiltered}
              itemName="planes"
            />}
          </div>
        </div>

      {/* Modales Modularizados de Plan */}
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
