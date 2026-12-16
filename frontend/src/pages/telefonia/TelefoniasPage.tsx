import React, { useState, useEffect } from "react";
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
import { TablaDatos, BotonFila } from '../../components/ui/TablaDatos';
import { Boton } from '../../components/ui/Boton';

export const TelefoniasPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRegistrar = tienePermiso('lineas_registrar');
  
  const [telefonias, setTelefonias] = useState<Telefonia[]>([]);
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

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscBroadcast} titulo="Telefonías" descripcion="Gestión de empresas operadoras telefónicas (Tigo, Entel, Viva)" regresarA="/admin/lineas" acciones={puedeRegistrar ? <Boton onClick={abrirModalRegistro}><VscAdd className="h-4 w-4" />Nueva Telefonía</Boton> : undefined} />

      <div className="space-y-6">
          {error && (
            <div className=" rounded-xl bg-red-100 dark:bg-red-900/30 px-4 py-3">
              <p className="text-xs font-semibold text-red-800 dark:text-red-400">{error}</p>
            </div>
          )}

          <TablaDatos
            filas={telefonias}
            cargando={cargando}
            clave={(t) => t.id}
            busqueda={(t) => t.nombre ?? ''}
            placeholder="Buscar telefonía..."
            iconoVacio={VscBroadcast}
            vacio="No se encontraron empresas de telefonía registradas."
            nombre="telefonías"
            columnas={[
              { titulo: 'ID', render: (t) => <span className="font-mono font-medium text-gray-700 dark:text-gray-300">#{t.id}</span> },
              { titulo: 'Nombre Operadora', render: (t) => <span className="text-sm font-bold">{t.nombre}</span> },
            ]}
            acciones={puedeRegistrar ? (t) => <BotonFila icono={VscEdit} titulo="Editar" tono="aviso" onClick={() => abrirModalEdicion(t)} /> : undefined}
          />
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
