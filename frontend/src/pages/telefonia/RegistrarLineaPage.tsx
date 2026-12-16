import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import {
  lineaService,
  Telefonia,
  PlanTelefonia,
  Personal,
  EstadoLinea,
  CelularLinea,
} from '../../services/telefonia/linea.service';
import { activoService } from '../../services/activos/activo.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import { marcaService, Marca } from '../../services/activos/marca.service';
import { proveedorService, Proveedor } from '../../services/activos/proveedor.service';
import {
  ModalCrearEditarPlan,
  ModalCrearCelular,
} from '../../components/telefonia/modals';
import {
  ModalCrearEditarPersonal,
} from '../../components/organizacion/modals';
import { VscAdd, VscCallIncoming } from 'react-icons/vsc';
import { SkeletonFormulario } from '../../components/ui/Skeleton';
import { Boton } from '../../components/ui/Boton';
import { BotonLink } from '../../components/ui/Controles';

export const RegistrarLineaPage: React.FC = () => {
  const navigate = useNavigate();
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [telefonias, setTelefonias] = useState<Telefonia[]>([]);
  const [planes, setPlanes] = useState<PlanTelefonia[]>([]);
  const [personalList, setPersonalList] = useState<Personal[]>([]);
  const [celulares, setCelulares] = useState<CelularLinea[]>([]);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);

  // Form states
  const [numero, setNumero] = useState('');
  const [activoId, setActivoId] = useState<string>('');
  const [planId, setPlanId] = useState<string>('');
  const [personalId, setPersonalId] = useState<string>('');
  const [estado, setEstado] = useState<EstadoLinea>('ACTIVA');
  const [observaciones, setObservaciones] = useState('');

  // Modales rápidos
  const [modalNuevoPlan, setModalNuevoPlan] = useState(false);
  const [modalNuevoPersonal, setModalNuevoPersonal] = useState(false);
  const [modalNuevoCelular, setModalNuevoCelular] = useState(false);

  const [datosNuevoPlan, setDatosNuevoPlan] = useState<{
    telefonia_id: string;
    nombre: string;
    costo: string;
    descripcion: string;
  }>({
    telefonia_id: '',
    nombre: '',
    costo: '',
    descripcion: '',
  });

  const [datosNuevoPersonal, setDatosNuevoPersonal] = useState({
    nombre: '',
    departamento: '',
    cargo: '',
  });

  const [datosNuevoCelular, setDatosNuevoCelular] = useState<{
    nombre: string;
    modelo: string;
    marca_id: string;
    lugar_id: string;
    proveedor_id: string;
    serie: string;
    memoria: string;
    capacidad_disco: string;
    procesador: string;
    imei_1: string;
    imei_2: string;
    accesorios: string;
    fecha_adquision: string;
    costo_adquision: string;
  }>({
    nombre: '',
    modelo: '',
    marca_id: '',
    lugar_id: '',
    proveedor_id: '',
    serie: '',
    memoria: '',
    capacidad_disco: '',
    procesador: '',
    imei_1: '',
    imei_2: '',
    accesorios: '',
    fecha_adquision: '',
    costo_adquision: '',
  });

  const [error, setError] = useState('');

  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Registrar Línea Telefónica';
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [telefoniasData, planesData, personalData, celularesData] = await Promise.all([
        lineaService.getTelefonias(),
        lineaService.getPlanes({ estado: 'DISPONIBLE' }),
        lineaService.getPersonal(),
        lineaService.getCelulares(),
      ]);

      setTelefonias(telefoniasData || []);
      setPlanes(planesData || []);
      setPersonalList((personalData || []).filter((p) => p.estado === 'ACTIVO'));
      setCelulares(celularesData || []);

      if (planesData && planesData.length > 0 && !planId) {
        setPlanId(String(planesData[0].id));
      }
      setCargando(false);

      Promise.all([
        lugarService.getAll(),
        marcaService.getAll(),
        proveedorService.getAll(),
      ])
        .then(([lugaresData, marcasData, proveedoresData]) => {
          setLugares(lugaresData || []);
          setMarcas(marcasData || []);
          setProveedores(proveedoresData || []);
        })
        .catch((err) => {
          console.warn('Carga complementaria:', err);
        });
    } catch (err: any) {
      console.error('Error al cargar datos:', err);
      setError(err.message || 'Error al cargar listas de selección');
      setCargando(false);
    }
  };

  const handleCrearPlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosNuevoPlan.telefonia_id || !datosNuevoPlan.nombre.trim() || !datosNuevoPlan.costo) {
      toast.error('Campos requeridos', 'Por favor completa la telefonía, nombre y costo');
      return;
    }

    showLoading();
    try {
      const nuevo = await lineaService.createPlan({
        telefonia_id: parseInt(datosNuevoPlan.telefonia_id),
        nombre: datosNuevoPlan.nombre.trim(),
        costo: parseFloat(datosNuevoPlan.costo),
        estado: 'DISPONIBLE',
        descripcion: datosNuevoPlan.descripcion.trim() || undefined,
      });

      toast.success('Plan creado', 'El plan ha sido registrado y seleccionado');
      setModalNuevoPlan(false);

      const planesActualizados = await lineaService.getPlanes({ estado: 'DISPONIBLE' });
      setPlanes(planesActualizados || []);
      if (nuevo?.id) {
        setPlanId(String(nuevo.id));
      }
    } catch (err: any) {
      toast.error('Error al crear plan', err.message || 'No se pudo registrar el plan');
    } finally {
      hideLoading();
    }
  };

  const handleCrearPersonalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosNuevoPersonal.nombre.trim() || !datosNuevoPersonal.departamento.trim() || !datosNuevoPersonal.cargo.trim()) {
      toast.error('Campos requeridos', 'Por favor completa el nombre, departamento y cargo');
      return;
    }

    showLoading();
    try {
      const nuevo = await lineaService.createPersonal({
        nombre: datosNuevoPersonal.nombre.trim(),
        departamento: datosNuevoPersonal.departamento.trim(),
        cargo: datosNuevoPersonal.cargo.trim(),
        estado: 'ACTIVO',
      });

      toast.success('Personal registrado', 'El colaborador ha sido registrado y seleccionado');
      setModalNuevoPersonal(false);

      const personalActualizado = await lineaService.getPersonal();
      setPersonalList((personalActualizado || []).filter((p) => p.estado === 'ACTIVO'));
      if (nuevo?.id) {
        setPersonalId(String(nuevo.id));
      }
    } catch (err: any) {
      toast.error('Error al registrar', err.message || 'No se pudo registrar el personal');
    } finally {
      hideLoading();
    }
  };

  const handleCrearCelularSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datosNuevoCelular.nombre.trim() || !datosNuevoCelular.modelo.trim() || !datosNuevoCelular.lugar_id) {
      toast.error('Campos requeridos', 'Por favor completa el nombre, modelo y ubicación del celular');
      return;
    }

    showLoading();
    try {
      const nuevoActivo = await activoService.create({
        nombre: datosNuevoCelular.nombre.trim(),
        tipo_activo: 'CELULAR',
        clasificacion: 'MENOR',
        lugar_id: parseInt(datosNuevoCelular.lugar_id),
        marca_id: datosNuevoCelular.marca_id ? parseInt(datosNuevoCelular.marca_id) : undefined,
        proveedor_id: datosNuevoCelular.proveedor_id ? parseInt(datosNuevoCelular.proveedor_id) : undefined,
        serie: datosNuevoCelular.serie.trim() || undefined,
        estado: 'DISPONIBLE',
        fecha_adquision: datosNuevoCelular.fecha_adquision || undefined,
        costo_adquision: datosNuevoCelular.costo_adquision ? parseFloat(datosNuevoCelular.costo_adquision) : undefined,
        datos_especificos: {
          modelo: datosNuevoCelular.modelo.trim(),
          procesador: datosNuevoCelular.procesador.trim() || null,
          memoria: datosNuevoCelular.memoria.trim() || null,
          capacidad_disco: datosNuevoCelular.capacidad_disco.trim() || null,
          imei_1: datosNuevoCelular.imei_1.trim() || null,
          imei_2: datosNuevoCelular.imei_2.trim() || null,
          accesorios: datosNuevoCelular.accesorios.trim() || null,
        },
      });

      toast.success('Celular registrado', `Equipo celular registrado [${nuevoActivo.codigo}]`);
      setModalNuevoCelular(false);

      const celularesActualizados = await lineaService.getCelulares();
      setCelulares(celularesActualizados || []);
      if (nuevoActivo?.id) {
        setActivoId(String(nuevoActivo.id));
      }
    } catch (err: any) {
      toast.error('Error al registrar celular', err.message || 'No se pudo crear el celular');
    } finally {
      hideLoading();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numero.trim()) {
      toast.error('Campo requerido', 'El número de teléfono es obligatorio');
      return;
    }
    if (!planId) {
      toast.error('Campo requerido', 'Debes seleccionar un plan tarifario');
      return;
    }

    showLoading();
    try {
      await lineaService.create({
        numero: numero.trim(),
        plan_id: parseInt(planId),
        activo_id: activoId ? parseInt(activoId) : null,
        personal_id: personalId ? parseInt(personalId) : null,
        estado,
        observaciones: observaciones.trim() || undefined,
      });

      toast.success('Línea registrada', 'La línea telefónica ha sido creada exitosamente');
      navigate('/admin/lineas');
    } catch (err: any) {
      toast.error('Error al registrar', err.message || 'No se pudo registrar la línea');
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscAdd} titulo="Registrar Línea Telefónica" descripcion="Asigna números móviles, planes tarifarios y equipos a los colaboradores corporativos" regresarA="/admin/lineas" />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="tarjeta p-6">
        {cargando ? (
          <SkeletonFormulario campos={8} />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Número Telefónico <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  placeholder="Ej: 77012345"
                  required
                  className="campo font-mono font-bold"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-black dark:text-white">
                    Plan Tarifario <span className="text-red-500">*</span>
                  </label>
                  <BotonLink tamano="xs"
                    type="button"
                    onClick={() => setModalNuevoPlan(true)}
                  >
                    <VscAdd className="w-3.5 h-3.5" />
                    <span>Nuevo Plan</span>
                  </BotonLink>
                </div>
                <select
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  required
                  className="campo"
                >
                  <option value="">-- Seleccionar Plan --</option>
                  {planes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.telefonia_nombre} - {p.nombre} (Bs. {parseFloat(String(p.costo)).toFixed(2)}/mes)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-black dark:text-white">
                    Colaborador Responsable (Personal)
                  </label>
                  <BotonLink tamano="xs"
                    type="button"
                    onClick={() => setModalNuevoPersonal(true)}
                  >
                    <VscAdd className="w-3.5 h-3.5" />
                    <span>Nuevo Colaborador</span>
                  </BotonLink>
                </div>
                <select
                  value={personalId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPersonalId(val);
                    if (!val && estado === 'ACTIVA') setEstado('DISPONIBLE');
                    if (val && estado === 'DISPONIBLE') setEstado('ACTIVA');
                  }}
                  className="campo"
                >
                  <option value="">-- Sin Asignar (Línea Disponible en Stock) --</option>
                  {personalList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} — {p.cargo} ({p.departamento})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-black dark:text-white">
                    Equipo Celular Vinculado
                  </label>
                  <BotonLink tamano="xs"
                    type="button"
                    onClick={() => setModalNuevoCelular(true)}
                  >
                    <VscAdd className="w-3.5 h-3.5" />
                    <span>Nuevo Celular</span>
                  </BotonLink>
                </div>
                <select
                  value={activoId}
                  onChange={(e) => setActivoId(e.target.value)}
                  className="campo"
                >
                  <option value="">-- Sin Celular (Solo Chip) --</option>
                  {celulares.map((cel) => (
                    <option
                      key={cel.id}
                      value={cel.id}
                      disabled={!cel.disponible_para_linea}
                    >
                      [{cel.codigo}] {cel.nombre} ({cel.modelo}) {cel.disponible_para_linea ? '' : '[Ocupado/No Disp.]'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Estado Inicial de la Línea
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as EstadoLinea)}
                className="campo"
              >
                <option value="ACTIVA">🟢 Activa (Asignada y en uso)</option>
                <option value="DISPONIBLE">🔵 Disponible (En stock)</option>
                <option value="BAJA">🔴 De Baja (Inactiva)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Observaciones / Notas Internas
              </label>
              <textarea
                rows={3}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Detalles sobre asignación, paquete o condición del servicio..."
                className="campo p-3 resize-none"
              ></textarea>
            </div>

            <div className="flex justify-end gap-3 border-t border-stroke pt-4 dark:border-stroke-dark">
              <Boton
                type="button"
                onClick={() => navigate('/admin/lineas')}
                variante="secondary"
              >
                Cancelar
              </Boton>
              <Boton
                type="submit"
              >
                <VscCallIncoming className="w-4 h-4" />
                <span>Guardar Línea</span>
              </Boton>
            </div>
          </form>
        )}
      </div>

      {/* Modales auxiliares */}
      <ModalCrearEditarPlan
        isOpen={modalNuevoPlan}
        telefonias={telefonias}
        formData={datosNuevoPlan}
        setFormData={setDatosNuevoPlan}
        onSubmit={handleCrearPlanSubmit}
        onClose={() => setModalNuevoPlan(false)}
      />

      <ModalCrearEditarPersonal
        isOpen={modalNuevoPersonal}
        formData={datosNuevoPersonal}
        setFormData={setDatosNuevoPersonal}
        onSubmit={handleCrearPersonalSubmit}
        onClose={() => setModalNuevoPersonal(false)}
      />

      <ModalCrearCelular
        isOpen={modalNuevoCelular}
        datosNuevoCelular={datosNuevoCelular}
        setDatosNuevoCelular={setDatosNuevoCelular}
        lugares={lugares}
        marcas={marcas}
        proveedores={proveedores}
        onSubmit={handleCrearCelularSubmit}
        onClose={() => setModalNuevoCelular(false)}
      />
    </div>
  );
};
