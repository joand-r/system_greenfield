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
import { useModalState } from "@/hooks";
import { TablaDatos, BotonFila, EstadoPill } from "@/components/ui/TablaDatos";
import { VscAdd, VscEdit, VscOrganization } from "react-icons/vsc";
import { Boton } from '../../components/ui/Boton';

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
  const personalFiltrado = personalList.filter((p) => !filtroDepartamento || p.departamento === filtroDepartamento);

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
      <EncabezadoPagina icono={VscOrganization} titulo="Personal de la Empresa" descripcion="Colaboradores de la empresa: departamento, cargo y disponibilidad" regresarA="/admin/panel" acciones={<Boton onClick={abrirModalRegistro}><VscAdd className="h-4 w-4" />Registrar Colaborador</Boton>} />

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
              <select value={filtroDepartamento} onChange={(e) => setFiltroDepartamento(e.target.value)} className="campo campo-sm" aria-label="Filtrar por departamento">
                <option value="">Todos los departamentos</option>
                {departamentos.map((dep) => (
                  <option key={dep} value={dep}>{dep}</option>
                ))}
              </select>
            }
            columnas={[
              { titulo: 'Nombre Completo', render: (p) => <span className="text-sm font-bold">{p.nombre}</span> },
              { titulo: 'Departamento', render: (p) => <span className="font-semibold text-primary dark:text-white">{p.departamento}</span> },
              { titulo: 'Cargo / Puesto', render: (p) => <span className="text-body-color dark:text-gray-300">{p.cargo}</span> },
              { titulo: 'Estado', render: (p) => <EstadoPill tono={p.estado === 'ACTIVO' ? 'ok' : 'neutro'}>{p.estado === 'ACTIVO' ? 'Disponible' : 'No disponible'}</EstadoPill> },
            ]}
            acciones={(p) => <BotonFila icono={VscEdit} titulo="Editar Personal" tono="aviso" onClick={() => abrirModalEdicion(p)} />}
          />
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
