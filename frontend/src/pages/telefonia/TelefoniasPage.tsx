import React, { useState, useEffect, useMemo } from "react";
import { CampoBusqueda } from '@/components/ui/CampoBusqueda';
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from "@/contexts/LoadingContext";
import { lineaService, Telefonia } from "@/services/telefonia/linea.service";
import InfoModal from "@/components/ui/InfoModal";
import { useToast } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  ModalCrearEditarTelefonia,
} from "@/components/telefonia/modals";
import { VscAdd, VscEdit, VscBroadcast } from "react-icons/vsc";
import { SkeletonTabla } from '../../components/ui/Skeleton';
import { usePaginada } from '../../hooks/usePaginada';

export const TelefoniasPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRegistrar = tienePermiso('lineas_registrar');
  
  const [telefonias, setTelefonias] = useState<Telefonia[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");
  
  // Modales
  const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);
  const [modalRegistroAbierto, setModalRegistroAbierto] = useState(false);
  const [telefoniaSeleccionada, setTelefoniaSeleccionada] = useState<Telefonia | null>(null);
  const [modalInfo, setModalInfo] = useState(false);

  // Estados de formulario
  const [datosEdicion, setDatosEdicion] = useState({ nombre: "" });
  const [datosRegistro, setDatosRegistro] = useState({ nombre: "" });

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = "Telefonías";
    cargarTelefonias();
  }, []);

  const cargarTelefonias = async () => {
    setCargando(true);
    try {
      const data = await lineaService.getTelefonias();
      setTelefonias(data || []);
    } catch (err: any) {
      console.error("Error al cargar telefonías:", err);
      setError(err.message || "Error al cargar las telefonías");
      setTelefonias([]);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalEdicion = (telefonia: Telefonia) => {
    setTelefoniaSeleccionada(telefonia);
    setDatosEdicion({ nombre: telefonia.nombre });
    setModalEdicionAbierto(true);
  };

  const cerrarModalEdicion = () => {
    setModalEdicionAbierto(false);
    setTelefoniaSeleccionada(null);
    setDatosEdicion({ nombre: "" });
  };

  const abrirModalRegistro = () => {
    setDatosRegistro({ nombre: "" });
    setModalRegistroAbierto(true);
  };

  const cerrarModalRegistro = () => {
    setModalRegistroAbierto(false);
    setDatosRegistro({ nombre: "" });
  };

  const handleRegistroSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosRegistro.nombre.trim()) {
      toast.error("Campo requerido", "El nombre es obligatorio");
      return;
    }

    showLoading();
    try {
      await lineaService.createTelefonia({ nombre: datosRegistro.nombre.trim() });
      toast.success("Telefonía registrada", "La empresa telefónica ha sido registrada exitosamente");
      cerrarModalRegistro();
      cargarTelefonias();
    } catch (err: any) {
      toast.error("Error al registrar", err.message || "No se pudo registrar la telefonía");
    } finally {
      hideLoading();
    }
  };

  const handleEdicionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!telefoniaSeleccionada) return;
    if (!datosEdicion.nombre.trim()) {
      toast.error("Campo requerido", "El nombre es obligatorio");
      return;
    }

    showLoading();
    try {
      await lineaService.updateTelefonia(telefoniaSeleccionada.id, {
        nombre: datosEdicion.nombre.trim(),
      });
      toast.success("Telefonía actualizada", "Los cambios han sido guardados exitosamente");
      cerrarModalEdicion();
      cargarTelefonias();
    } catch (err: any) {
      toast.error("Error al actualizar", err.message || "No se pudo actualizar la telefonía");
    } finally {
      hideLoading();
    }
  };

  const telefoniasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return telefonias || [];
    return (telefonias || []).filter((t) => t.nombre?.toLowerCase().includes(q));
  }, [telefonias, busqueda]);

  const pag = usePaginada(telefoniasFiltradas, 10, 'telefonías');

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscBroadcast} titulo="Telefonías" descripcion="Gestión de empresas operadoras telefónicas (Tigo, Entel, Viva)" regresarA="/admin/lineas" acciones={puedeRegistrar ? <button onClick={abrirModalRegistro} className="btn btn-md btn-primary"><VscAdd className="h-4 w-4" />Nueva Telefonía</button> : undefined} />

      <div className="space-y-6">
          {error && (
            <div className=" rounded-xl bg-red-100 dark:bg-red-900/30 px-4 py-3">
              <p className="text-xs font-semibold text-red-800 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Barra superior con Filtros y Botón */}
          <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar telefonía..." />

          {/* Tabla de Telefonías */}
          <div className="tarjeta overflow-hidden">
            {cargando ? (
              <SkeletonTabla sinMarco filas={8} columnas={4} />
            ) : (
              <>
              <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      ID
                    </th>
                    <th className="px-6 py-4 text-left">
                      Nombre Operadora
                    </th>
                    <th className="px-6 py-4 text-center">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                  {telefoniasFiltradas.length > 0 ? (
                    pag.visibles.map((telefonia) => (
                      <tr
                        key={telefonia.id}
                        className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <td className="px-6 py-4 font-mono font-medium text-gray-700 dark:text-gray-300">
                          #{telefonia.id}
                        </td>
                        <td className="px-6 py-4 font-bold text-black dark:text-white text-sm">
                          {telefonia.nombre}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-3">
                            {puedeRegistrar && <button
                              onClick={() => abrirModalEdicion(telefonia)}
                              className="group relative inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700 transition-all text-white shadow-sm hover:shadow-md cursor-pointer"
                              title="Editar"
                            >
                              <VscEdit className="w-4 h-4 text-white" />
                            </button>}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-gray-500">
                        No se encontraron empresas de telefonía registradas.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {pag.pie}
            </>
            )}
          </div>
        </div>

      {/* Modales Modularizados de Telefonía */}
      <ModalCrearEditarTelefonia
        isOpen={modalRegistroAbierto}
        modoEdicion={false}
        nombre={datosRegistro.nombre}
        setNombre={(nombre) => setDatosRegistro({ nombre })}
        onSubmit={handleRegistroSubmit}
        onClose={cerrarModalRegistro}
      />

      <ModalCrearEditarTelefonia
        isOpen={modalEdicionAbierto}
        modoEdicion={true}
        telefoniaSeleccionada={telefoniaSeleccionada}
        nombre={datosEdicion.nombre}
        setNombre={(nombre) => setDatosEdicion({ nombre })}
        onSubmit={handleEdicionSubmit}
        onClose={cerrarModalEdicion}
      />

      <InfoModal
        isOpen={modalInfo}
        onClose={() => setModalInfo(false)}
        title="Acción Restringida"
        message="Las empresas de telefonía forman parte de la configuración del sistema."
      />
    </div>
  );
};

export default TelefoniasPage;
