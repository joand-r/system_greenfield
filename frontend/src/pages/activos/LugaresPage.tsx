import React, { useState, useEffect } from 'react';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { lugarService, Lugar, TipoLugar } from '../../services/activos/lugar.service';
import { lineaService } from '../../services/telefonia/linea.service';
import InfoModal from '../../components/ui/InfoModal';
import {
  ModalCrearEditarLugar,
  DatosLugar,
  datosLugarVacios,
  datosLugarAApi,
  lugarADatos,
} from '../../components/activos/modals/ModalCrearEditarLugar';
import { useModalState } from '../../hooks';
import { TablaDatos, EstadoPill, TonoFila, BotonEditar, BotonEliminar } from '../../components/ui/TablaDatos';
import { VscLocation } from 'react-icons/vsc';

import { BotonNuevo } from '../../components/ui/Boton';
import { comoErrorApp } from '../../utils/errores';

export const LugaresPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [error, setError] = useState('');

  const modalEdicion = useModalState<Lugar>();
  const modalRegistro = useModalState();
  const modalInfo = useModalState();

  const [datosEdicion, setDatosEdicion] = useState<DatosLugar>(datosLugarVacios);
  const [datosRegistro, setDatosRegistro] = useState<DatosLugar>(datosLugarVacios);
  const [personal, setPersonal] = useState<{ id: number; nombre: string }[]>([]);

  const tiposLugar: { id: TipoLugar; nombre: string }[] = [
    { id: 'VIVIENDA', nombre: 'Vivienda' },
    { id: 'OFICINA', nombre: 'Oficina' },
    { id: 'ALMACEN', nombre: 'Almacén' },
    { id: 'CENTER', nombre: 'Center' },
    { id: 'PROPIEDAD', nombre: 'Propiedad' },
  ];

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Lista de Lugares';
    cargarLugares();
    lineaService
      .getPersonal({ asignable: true })
      .then((lista) =>
        setPersonal((lista || []).filter((p) => p.estado === 'ACTIVO').map((p) => ({ id: p.id, nombre: p.nombre }))),
      )
      .catch(() => setPersonal([]));
  }, []);

  const cargarLugares = async () => {
    setCargando(true);
    try {
      const data = await lugarService.getAll();
      setLugares(data || []);
    } catch (causa) {
      const err = comoErrorApp(causa);
      console.error('Error al cargar lugares:', err);
      setError(err.message || 'Error al cargar los lugares');
      setLugares([]);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalEditar = (lugar: Lugar) => {
    setDatosEdicion(lugarADatos(lugar));
    modalEdicion.open(lugar);
  };

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosRegistro.tipo) {
      toast.error('Campo requerido', 'Debe seleccionar un tipo de lugar');
      return;
    }

    showLoading();
    try {
      await lugarService.create(datosLugarAApi(datosRegistro));

      toast.success('Lugar creado', 'El lugar se ha creado correctamente');
      modalRegistro.close();
      setDatosRegistro(datosLugarVacios);
      cargarLugares();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('Error al crear', err.message || 'No se pudo crear el lugar');
    } finally {
      hideLoading();
    }
  };

  const handleEditar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEdicion.data) return;

    if (!datosEdicion.tipo) {
      toast.error('Campo requerido', 'Debe seleccionar un tipo de lugar');
      return;
    }

    showLoading();
    try {
      await lugarService.update(modalEdicion.data.id, datosLugarAApi(datosEdicion));

      toast.success('Lugar actualizado', 'El lugar se ha actualizado correctamente');
      modalEdicion.close();
      cargarLugares();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('Error al actualizar', err.message || 'No se pudo actualizar el lugar');
    } finally {
      hideLoading();
    }
  };

  const lugaresFiltrados = lugares.filter((l) => !filtroTipo || l.tipo === filtroTipo);
  const tonoTipo = (tipo: string): TonoFila =>
    (
      ({ OFICINA: 'info', ALMACEN: 'aviso', VIVIENDA: 'ok', CENTER: 'primario', PROPIEDAD: 'peligro' }) as Record<
        string,
        TonoFila
      >
    )[tipo] ?? 'neutro';

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscLocation}
        titulo="Lugares y Ubicaciones"
        descripcion="Gestiona las sedes, almacenes y propiedades donde operan los activos"
        regresarA="/admin/panel"
        meta={<>Total lugares: {lugares.length}</>}
        acciones={<BotonNuevo onClick={() => modalRegistro.open()}>Nuevo lugar</BotonNuevo>}
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <TablaDatos
        filas={lugaresFiltrados}
        cargando={cargando}
        clave={(l) => l.id}
        busqueda={(l) => `${l.nombre} ${l.inicial ?? ''}`}
        placeholder="Buscar por nombre o inicial..."
        iconoVacio={VscLocation}
        vacio="No se encontraron ubicaciones"
        nombre="lugares"
        colorFila={(l) => tonoTipo(l.tipo)}
        barra={
          <select
            aria-label="Filtrar por tipo"
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="campo campo-sm"
          >
            <option value="">Todos los tipos</option>
            {tiposLugar.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        }
        columnas={[
          {
            titulo: 'Inicial',
            render: (l) => (
              <span className="rounded-lg bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-primary dark:text-white">
                {l.inicial}
              </span>
            ),
          },
          {
            titulo: 'Nombre de la Ubicación',
            render: (l) => (
              <>
                <span className="font-semibold">{l.nombre}</span>
                {l.tipo === 'CENTER' && (
                  <p className="mt-0.5 text-[11px] font-normal text-body-color">
                    {[
                      l.zona,
                      l.superficie_ha != null ? `${l.superficie_ha} ha` : null,
                      l.suelo,
                      l.responsable_nombre ? `Resp.: ${l.responsable_nombre}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Sin datos del center'}
                  </p>
                )}
              </>
            ),
          },
          { titulo: 'Tipo', render: (l) => <EstadoPill tono={tonoTipo(l.tipo)}>{l.tipo}</EstadoPill> },
        ]}
        acciones={(l) => (
          <>
            <BotonEditar titulo="Editar Lugar" onClick={() => abrirModalEditar(l)} />
            <BotonEliminar titulo="Eliminar Lugar" onClick={() => modalInfo.open()} />
          </>
        )}
      />

      <ModalCrearEditarLugar
        isOpen={modalRegistro.isOpen}
        onClose={modalRegistro.close}
        onSubmit={handleCrear}
        formData={datosRegistro}
        setFormData={setDatosRegistro}
        tiposLugar={tiposLugar}
        personal={personal}
        modoEdicion={false}
      />

      <ModalCrearEditarLugar
        isOpen={modalEdicion.isOpen}
        onClose={modalEdicion.close}
        onSubmit={handleEditar}
        formData={datosEdicion}
        setFormData={setDatosEdicion}
        tiposLugar={tiposLugar}
        personal={personal}
        modoEdicion={true}
        lugar={modalEdicion.data}
      />

      <InfoModal
        isOpen={modalInfo.isOpen}
        onClose={modalInfo.close}
        title="Acción no permitida"
        message="Por políticas de integridad referencial, las ubicaciones que tienen activos asignados o códigos correlativos generados no pueden ser eliminadas. Para desactivar un lugar, retira primero todos sus activos asociados."
      />
    </div>
  );
};
