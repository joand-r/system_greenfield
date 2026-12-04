import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import React, { useState, useEffect, useMemo } from "react";
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from "@/contexts/LoadingContext";
import {
  lineaService,
  Personal,
  EstadoPersonal,
} from "@/services/telefonia/linea.service";
import InfoModal from "@/components/ui/InfoModal";
import { useToast } from "@/contexts/ToastContext";
import {
  ModalCrearEditarPersonal,
} from "@/components/organizacion/modals";
import { useModalState, useDataTable } from "@/hooks";
import { PaginationControl } from "@/components/ui/PaginationControl";
import { VscAdd, VscEdit, VscOrganization } from "react-icons/vsc";
import { SkeletonTabla } from '../../components/ui/Skeleton';

export const PersonalPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [personalList, setPersonalList] = useState<Personal[]>([]);
  const [filtroDepartamento, setFiltroDepartamento] = useState("");
  const [error, setError] = useState("");

  // Modales gestionados con useModalState
  const modalEdicion = useModalState<Personal>();
  const modalRegistro = useModalState();
  const modalInfo = useModalState();


  // Formularios
  const [datosRegistro, setDatosRegistro] = useState({
    nombre: "",
    departamento: "",
    cargo: "",
    ci: "",
    zona: "",
    estado: "ACTIVO" as EstadoPersonal,
  });

  const [datosEdicion, setDatosEdicion] = useState({
    nombre: "",
    departamento: "",
    cargo: "",
    ci: "",
    zona: "",
    estado: "ACTIVO" as EstadoPersonal,
  });

  // Departamentos únicos para el filtro
  const departamentos = useMemo(() => {
    const deps = new Set(personalList.map((p) => p.departamento).filter(Boolean));
    return Array.from(deps);
  }, [personalList]);

  // Hook DataTable para búsqueda con debounce, filtrado y paginación
  const {
    searchTerm: busqueda,
    setSearchTerm: setBusqueda,
    paginatedData: personalPaginado,
    totalFiltered,
    pagination,
  } = useDataTable<Personal>({
    data: personalList,
    searchFields: ["nombre", "departamento", "cargo"],
    pageSize: 10,
    filterFn: (p) => {
      if (filtroDepartamento && p.departamento !== filtroDepartamento) return false;
      return true;
    },
  });

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = "Personal y Asignaciones";
    cargarPersonal();
  }, []);

  const cargarPersonal = async () => {
    setCargando(true);
    try {
      const data = await lineaService.getPersonal();
      setPersonalList(data || []);
    } catch (err: any) {
      console.error("Error al cargar personal:", err);
      setError(err.message || "Error al cargar la lista de personal");
    } finally {
      setCargando(false);
    }
  };

  const abrirModalRegistro = () => {
    setDatosRegistro({
      nombre: "",
      departamento: "",
      cargo: "",
      ci: "",
      zona: "",
      estado: "ACTIVO",
    });
    modalRegistro.open();
  };

  const abrirModalEdicion = (p: Personal) => {
    setDatosEdicion({
      nombre: p.nombre,
      departamento: p.departamento,
      cargo: p.cargo,
      ci: p.ci || "",
      zona: p.zona || "",
      estado: p.estado,
    });
    modalEdicion.open(p);
  };

  const handleRegistroSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosRegistro.nombre.trim() || !datosRegistro.departamento.trim() || !datosRegistro.cargo.trim()) {
      toast.error("Campos requeridos", "Por favor completa el nombre, departamento y cargo");
      return;
    }

    showLoading();
    try {
      await lineaService.createPersonal({
        nombre: datosRegistro.nombre.trim(),
        departamento: datosRegistro.departamento.trim(),
        cargo: datosRegistro.cargo.trim(),
        ci: datosRegistro.ci.trim() || undefined,
        zona: datosRegistro.zona.trim() || undefined,
        estado: datosRegistro.estado,
      });
      toast.success("Personal registrado", "El colaborador ha sido registrado exitosamente");
      modalRegistro.close();
      cargarPersonal();
    } catch (err: any) {
      toast.error("Error al registrar", err.message || "No se pudo registrar el personal");
    } finally {
      hideLoading();
    }
  };

  const handleEdicionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEdicion.data) return;
    if (!datosEdicion.nombre.trim() || !datosEdicion.departamento.trim() || !datosEdicion.cargo.trim()) {
      toast.error("Campos requeridos", "Por favor completa todos los campos obligatorios");
      return;
    }

    showLoading();
    try {
      await lineaService.updatePersonal(modalEdicion.data.id, {
        nombre: datosEdicion.nombre.trim(),
        departamento: datosEdicion.departamento.trim(),
        cargo: datosEdicion.cargo.trim(),
        ci: datosEdicion.ci.trim(),
        zona: datosEdicion.zona.trim(),
        estado: datosEdicion.estado,
      });
      toast.success("Personal actualizado", "Los datos han sido guardados exitosamente");
      modalEdicion.close();
      cargarPersonal();
    } catch (err: any) {
      toast.error("Error al actualizar", err.message || "No se pudo actualizar el colaborador");
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscOrganization} titulo="Personal de la Empresa" descripcion="Colaboradores de la empresa: departamento, cargo y disponibilidad" regresarA="/admin/panel" acciones={<button onClick={abrirModalRegistro} className="btn btn-md btn-primary"><VscAdd className="h-4 w-4" />Registrar Colaborador</button>} />

      <div className="space-y-6">
          {error && (
            <div className=" rounded-xl bg-red-100 dark:bg-red-900/30 px-4 py-3">
              <p className="text-xs font-semibold text-red-800 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Estadísticas de Personal */}
          <div className=" grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="tarjeta p-5">
              <p className="text-[10px] font-semibold text-body-color dark:text-gray-400 uppercase tracking-wider">
                Total Colaboradores
              </p>
              <p className="text-2xl font-bold text-primary">{personalList.length}</p>
            </div>
            <div className="tarjeta p-5">
              <p className="text-[10px] font-semibold text-body-color dark:text-gray-400 uppercase tracking-wider">
                Disponibles
              </p>
              <p className="text-2xl font-bold text-emerald-600">
                {personalList.filter((p) => p.estado === "ACTIVO").length}
              </p>
            </div>
            <div className="tarjeta p-5">
              <p className="text-[10px] font-semibold text-body-color dark:text-gray-400 uppercase tracking-wider">
                Departamentos Registrados
              </p>
              <p className="text-2xl font-bold text-indigo-600">{departamentos.length}</p>
            </div>
          </div>
          <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar colaborador: nombre, cargo o departamento..." />


          {/* Barra de Filtros y Acciones */}
          <div className="tarjeta p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">

              <div>
                <label className="mb-2 block text-xs font-bold text-black dark:text-white">
                  Filtrar por Departamento
                </label>
                <select
                  value={filtroDepartamento}
                  onChange={(e) => setFiltroDepartamento(e.target.value)}
                  className="campo"
                >
                  <option value="">Todos los departamentos</option>
                  {departamentos.map((dep) => (
                    <option key={dep} value={dep}>
                      {dep}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Tabla de Personal */}
          <div className="tarjeta overflow-hidden">
            {cargando ? (
              <SkeletonTabla sinMarco filas={8} columnas={5} />
            ) : (
              <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      Nombre Completo
                    </th>
                    <th className="px-6 py-4 text-left">
                      Departamento
                    </th>
                    <th className="px-6 py-4 text-left">
                      Cargo / Puesto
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
                  {personalPaginado.length > 0 ? (
                    personalPaginado.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <td className="px-6 py-4 font-bold text-black dark:text-white text-sm">
                          {p.nombre}
                        </td>
                        <td className="px-6 py-4 font-semibold text-primary">
                          {p.departamento}
                        </td>
                        <td className="px-6 py-4 text-body-color dark:text-gray-300">
                          {p.cargo}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold border ${
                              p.estado === "ACTIVO"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/30 dark:text-emerald-400"
                                : "bg-zinc-100 text-zinc-600 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-400"
                            }`}
                          >
                            {p.estado === "ACTIVO" ? "Disponible" : "No disponible"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => abrirModalEdicion(p)}
                              className="group relative inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700 transition-all text-white shadow-sm hover:shadow-md cursor-pointer"
                              title="Editar Personal"
                            >
                              <VscEdit className="w-4 h-4 text-white" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                        No se encontraron colaboradores registrados con los filtros seleccionados.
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
              itemName="colaboradores"
            />}
          </div>
        </div>

      {/* Modal de Registro */}
      <ModalCrearEditarPersonal
        isOpen={modalRegistro.isOpen}
        modoEdicion={false}
        formData={datosRegistro}
        setFormData={setDatosRegistro}
        onSubmit={handleRegistroSubmit}
        onClose={modalRegistro.close}
      />

      {/* Modal de Edición */}
      <ModalCrearEditarPersonal
        isOpen={modalEdicion.isOpen}
        modoEdicion={true}
        personalSeleccionado={modalEdicion.data}
        formData={datosEdicion}
        setFormData={setDatosEdicion}
        onSubmit={handleEdicionSubmit}
        onClose={modalEdicion.close}
      />

      {/* Modal Informativo */}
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
