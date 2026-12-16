import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { movimientoService } from '../../services/activos/movimiento.service';
import { activoService, Activo } from '../../services/activos/activo.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import SearchableSelect from '../../components/ui/SearchableSelect';
import { VscArrowSwap, VscPackage } from 'react-icons/vsc';
import { SkeletonFormulario } from '../../components/ui/Skeleton';
import { Boton } from '../../components/ui/Boton';

export const RegistrarMovimientoPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const navigate = useNavigate();

  const [activos, setActivos] = useState<Activo[]>([]);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [cargando, setCargando] = useState(true);
  const [activoSeleccionado, setActivoSeleccionado] = useState<Activo | null>(null);

  useEffect(() => {
    document.title = 'Registrar Movimiento';
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [activosData, lugaresData] = await Promise.all([
        activoService.getAll({ vista: 'servicio' }),
        lugarService.getAll(),
      ]);
      setActivos(activosData || []);
      setLugares(lugaresData || []);
    } catch (error: any) {
      console.error('Error al cargar datos:', error);
      toast.error('Error al cargar', 'No se pudieron cargar los datos necesarios');
    } finally {
      setCargando(false);
    }
  };

  const [formData, setFormData] = useState({
    activo_id: '',
    lugar_origen_id: '',
    lugar_destino_id: '',
    fecha_movimiento: new Date().toISOString().split('T')[0],
    responsable: '',
    observaciones: '',
    estado: 'DISPONIBLE',
  });

  const [error, setError] = useState('');

  const ESTADOS_BAJA_SIN_DESTINO = ['VENDIDO', 'DONADO', 'DANADO'];
  const requiereDestino = !ESTADOS_BAJA_SIN_DESTINO.includes(formData.estado);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (name === 'activo_id') {
      if (value) {
        const activoElegido = activos.find((a) => String(a.id) === String(value));
        setActivoSeleccionado(activoElegido ?? null);
        setFormData((prev) => ({
          ...prev,
          activo_id: value,
          lugar_origen_id: activoElegido?.lugar_id ? String(activoElegido.lugar_id) : '',
        }));
      } else {
        setActivoSeleccionado(null);
        setFormData((prev) => ({ ...prev, activo_id: '', lugar_origen_id: '' }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!formData.activo_id) {
      setError('Debe seleccionar un activo');
      return;
    }

    if (!formData.lugar_origen_id) {
      setError('Debe seleccionar un lugar de origen');
      return;
    }

    if (requiereDestino && !formData.lugar_destino_id) {
      setError('Debe seleccionar un lugar de destino');
      return;
    }

    if (requiereDestino && formData.lugar_origen_id === formData.lugar_destino_id) {
      setError('El lugar de origen y destino no pueden ser el mismo');
      return;
    }

    if (!formData.responsable.trim()) {
      setError('Debe ingresar el nombre del responsable');
      return;
    }

    showLoading();

    try {
      const dataToSend = {
        activo_id: parseInt(formData.activo_id),
        lugar_origen_id: parseInt(formData.lugar_origen_id),
        ...(requiereDestino && formData.lugar_destino_id
          ? { lugar_destino_id: parseInt(formData.lugar_destino_id) }
          : {}),
        fecha_movimiento: formData.fecha_movimiento,
        responsable: formData.responsable.trim(),
        observaciones: formData.observaciones || undefined,
        estado: formData.estado,
      };

      const nuevoMovimiento = await movimientoService.create(dataToSend);

      hideLoading();
      toast.success(
        'Movimiento registrado',
        `El movimiento ${nuevoMovimiento.codigo_movimiento} ha sido registrado exitosamente`
      );

      navigate('/admin/movimientos');
    } catch (err: any) {
      console.error('Error al registrar movimiento:', err);
      setError(err.message || 'Error al registrar el movimiento');
      hideLoading();
      toast.error('Error al registrar', err.message || 'No se pudo registrar el movimiento');
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscArrowSwap} titulo="Registrar Movimiento" descripcion="Registra un traslado entre ubicaciones o una baja definitiva de un activo" regresarA="/admin/movimientos" />

      <div className="mx-auto max-w-3xl tarjeta p-6">
        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {cargando ? (
          <SkeletonFormulario campos={5} />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 text-xs">
            {/* Selector de Activo con Autocomplete */}
            <div>
              <SearchableSelect
                label="Seleccionar Activo *"
                placeholder="Buscar por nombre o código de activo..."
                value={formData.activo_id}
                options={activos.map((a) => ({
                  id: a.id,
                  label: a.nombre,
                  sublabel: `${a.codigo} • ${a.lugar_nombre || 'Sin ubicación'}`,
                }))}
                required
                onChange={(val) => {
                  handleChange({
                    target: { name: 'activo_id', value: String(val) },
                  } as any);
                }}
              />
            </div>

            {/* Tarjeta del Activo Seleccionado */}
            {activoSeleccionado && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 dark:bg-primary/10">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <VscPackage className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-black dark:text-white">
                      [{activoSeleccionado.codigo}] {activoSeleccionado.nombre}
                    </h4>
                    <p className="text-[11px] text-body-color dark:text-body-color-dark">
                      Ubicación actual: <strong>{activoSeleccionado.lugar_nombre}</strong> • Estado actual:{' '}
                      <strong>{activoSeleccionado.estado}</strong>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Origen y Destino */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Lugar de Origen <span className="text-red-500">*</span>
                </label>
                <select
                  name="lugar_origen_id"
                  value={formData.lugar_origen_id}
                  onChange={handleChange}
                  required
                  className="campo"
                >
                  <option value="">-- Seleccionar Origen --</option>
                  {lugares.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nombre} ({l.inicial})
                    </option>
                  ))}
                </select>
              </div>

              {requiereDestino ? (
                <div>
                  <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                    Lugar de Destino <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="lugar_destino_id"
                    value={formData.lugar_destino_id}
                    onChange={handleChange}
                    required={requiereDestino}
                    className="campo"
                  >
                    <option value="">-- Seleccionar Destino --</option>
                    {lugares.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.nombre} ({l.inicial})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 flex items-center">
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    ⚠️ El estado seleccionado (<strong>{formData.estado}</strong>) desincorpora el activo del inventario y no requiere lugar de destino.
                  </p>
                </div>
              )}
            </div>

            {/* Fecha, Estado Resultante y Responsable */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Fecha del Movimiento <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="fecha_movimiento"
                  value={formData.fecha_movimiento}
                  onChange={handleChange}
                  required
                  className="campo"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Estado Resultante <span className="text-red-500">*</span>
                </label>
                <select
                  name="estado"
                  value={formData.estado}
                  onChange={handleChange}
                  className="campo font-bold"
                >
                  <option value="DISPONIBLE">DISPONIBLE (Traslado a Almacén)</option>
                  <option value="ASIGNADO">ASIGNADO (En uso en nueva sede)</option>
                  <option value="DESUSO">DESUSO (Almacenado temporal)</option>
                  <option value="DANADO">DAÑADO (Baja por daño)</option>
                  <option value="DONADO">DONADO (Baja por donación)</option>
                  <option value="VENDIDO">VENDIDO (Baja por venta)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Responsable del Traslado <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="responsable"
                  value={formData.responsable}
                  onChange={handleChange}
                  placeholder="Nombre completo..."
                  required
                  className="campo"
                />
              </div>
            </div>

            {/* Observaciones */}
            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Observaciones / Justificación
              </label>
              <textarea
                rows={3}
                name="observaciones"
                value={formData.observaciones}
                onChange={handleChange}
                placeholder="Detalles sobre el transporte, transportadora, guía de remisión o motivo de baja..."
                className="campo p-3 resize-none"
              ></textarea>
            </div>

            <div className="flex justify-end gap-3 border-t border-stroke pt-4 dark:border-stroke-dark">
              <Boton
                type="button"
                onClick={() => navigate('/admin/movimientos')}
                variante="secondary"
              >
                Cancelar
              </Boton>
              <Boton
                type="submit"
              >
                <VscArrowSwap className="w-4 h-4" />
                <span>Registrar Movimiento</span>
              </Boton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
