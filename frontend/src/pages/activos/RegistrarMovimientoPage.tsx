import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { movimientoService } from '../../services/activos/movimiento.service';
import { activoService, Activo } from '../../services/activos/activo.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import SearchableSelect from '../../components/ui/SearchableSelect';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { VscArrowSwap, VscPackage, VscTrash } from 'react-icons/vsc';
import { SkeletonFormulario } from '../../components/ui/Skeleton';
import { Boton } from '../../components/ui/Boton';
import { comoErrorApp } from '../../utils/errores';

type TipoMovimiento = 'TRASLADO' | 'BAJA';

const ESTADOS_TRASLADO = [
  { valor: 'DISPONIBLE', titulo: 'Disponible', detalle: 'Queda disponible en el nuevo lugar' },
  { valor: 'ASIGNADO', titulo: 'Asignado', detalle: 'Queda en uso en el nuevo lugar' },
  { valor: 'DESUSO', titulo: 'En desuso', detalle: 'Queda guardado sin usarse' },
  { valor: 'REPARADO', titulo: 'Reparado', detalle: 'Vuelve al servicio tras una reparación' },
] as const;

const MOTIVOS_BAJA = [
  { valor: 'VENDIDO', titulo: 'Vendido' },
  { valor: 'DONADO', titulo: 'Donado' },
  { valor: 'DANADO', titulo: 'Dañado' },
  { valor: 'EXTRAVIADO', titulo: 'Extraviado' },
] as const;

const TarjetaTipo: React.FC<{
  activa: boolean;
  peligro?: boolean;
  titulo: string;
  detalle: string;
  onClick: () => void;
  children?: React.ReactNode;
}> = ({ activa, peligro, titulo, detalle, onClick, children }) => (
  <button
    type="button"
    role="radio"
    aria-checked={activa}
    onClick={onClick}
    className={`rounded-xl border p-4 text-left transition ${
      activa
        ? peligro
          ? 'border-red-500 bg-red-500/5 ring-1 ring-red-500 dark:bg-red-500/10'
          : 'border-primary bg-primary/5 ring-1 ring-primary dark:bg-primary/10'
        : 'border-stroke hover:border-primary/50 dark:border-stroke-dark'
    }`}
  >
    <span className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
      {children}
      {titulo}
    </span>
    <span className="mt-1 block text-[11px] text-body-color dark:text-body-color-dark">{detalle}</span>
  </button>
);

const Numero: React.FC<{ n: number; titulo: string }> = ({ n, titulo }) => (
  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] text-white">{n}</span>
    {titulo}
  </h3>
);

export const RegistrarMovimientoPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();
  const navigate = useNavigate();

  const [activos, setActivos] = useState<Activo[]>([]);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [cargando, setCargando] = useState(true);
  const [activoId, setActivoId] = useState('');
  const [tipo, setTipo] = useState<TipoMovimiento>('TRASLADO');
  const [estadoTraslado, setEstadoTraslado] = useState<string>('DISPONIBLE');
  const [motivoBaja, setMotivoBaja] = useState<string>('VENDIDO');
  const [origenManual, setOrigenManual] = useState('');
  const [destinoId, setDestinoId] = useState('');
  const [fecha, setFecha] = useState(() => new Date().toISOString().split('T')[0]);
  const [responsable, setResponsable] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    document.title = 'Registrar Movimiento';
    const cargarDatos = async () => {
      try {
        const [activosData, lugaresData] = await Promise.all([
          activoService.getAll({ vista: 'servicio' }),
          lugarService.getAll(),
        ]);
        setActivos(activosData || []);
        setLugares(lugaresData || []);
      } catch (causa) {
        console.error('Error al cargar datos:', comoErrorApp(causa));
        toast.error('Error al cargar', 'No se pudieron cargar los datos necesarios');
      } finally {
        setCargando(false);
      }
    };
    cargarDatos();
  }, [toast]);

  const activo = useMemo(() => activos.find((a) => String(a.id) === activoId) ?? null, [activos, activoId]);
  const origenId = activo?.lugar_id ? String(activo.lugar_id) : origenManual;
  const esTraslado = tipo === 'TRASLADO';
  const estadoFinal = esTraslado ? estadoTraslado : motivoBaja;
  const esVehiculo = activo?.tipo_activo === 'VEHICULO';
  const detalleTraslado = ESTADOS_TRASLADO.find((e) => e.valor === estadoTraslado)?.detalle;
  const tituloBaja = MOTIVOS_BAJA.find((m) => m.valor === motivoBaja)?.titulo.toLowerCase() ?? '';

  const validar = (): string => {
    if (!activo) return 'Debes seleccionar un activo';
    if (!origenId) return 'Debes indicar de qué lugar sale el activo';
    if (esTraslado && !destinoId) return 'Debes elegir a qué lugar se traslada';
    if (esTraslado && destinoId === origenId) return 'El lugar de destino debe ser distinto al de origen';
    if (!responsable.trim()) return 'Debes ingresar el nombre del responsable';
    return '';
  };

  const guardar = async () => {
    setConfirmando(false);
    showLoading();
    try {
      const nuevo = await movimientoService.create({
        activo_id: Number(activoId),
        lugar_origen_id: Number(origenId),
        ...(esTraslado ? { lugar_destino_id: Number(destinoId) } : {}),
        fecha_movimiento: fecha,
        responsable: responsable.trim(),
        observaciones: observaciones || undefined,
        estado: estadoFinal,
      });
      hideLoading();
      toast.success(
        esTraslado ? 'Movimiento registrado' : 'Activo dado de baja',
        `El movimiento ${nuevo.codigo_movimiento} ha sido registrado exitosamente`,
      );
      navigate('/admin/movimientos');
    } catch (causa) {
      const err = comoErrorApp(causa);
      console.error('Error al registrar movimiento:', err);
      setError(err.message || 'Error al registrar el movimiento');
      hideLoading();
      toast.error('Error al registrar', err.message || 'No se pudo registrar el movimiento');
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problema = validar();
    setError(problema);
    if (problema) return;
    if (esTraslado) guardar();
    else setConfirmando(true);
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscArrowSwap}
        titulo="Registrar Movimiento"
        descripcion="Traslada un activo a otro lugar o dalo de baja (vendido, donado o dañado)"
        regresarA="/admin/movimientos"
      />

      <div className="mx-auto max-w-3xl tarjeta p-6">
        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {cargando ? (
          <SkeletonFormulario campos={5} />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 text-xs">
            <section className="space-y-3">
              <Numero n={1} titulo="¿Qué activo?" />
              <SearchableSelect
                label="Activo *"
                placeholder="Buscar por nombre o código de activo..."
                value={activoId}
                options={activos.map((a) => ({
                  id: a.id,
                  label: a.nombre,
                  sublabel: `${a.codigo} • ${a.lugar_nombre || 'Sin ubicación'}`,
                }))}
                required
                onChange={(val) => setActivoId(val ? String(val) : '')}
              />
              {activo && (
                <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 dark:bg-primary/10">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <VscPackage className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-black dark:text-white">
                      [{activo.codigo}] {activo.nombre}
                    </h4>
                    <p className="text-[11px] text-body-color dark:text-body-color-dark">
                      Ubicación actual: <strong>{activo.lugar_nombre || 'Sin ubicación'}</strong> • Estado actual:{' '}
                      <strong>{activo.estado}</strong>
                    </p>
                  </div>
                </div>
              )}
            </section>

            {activo && (
              <>
                <section className="space-y-3">
                  <Numero n={2} titulo="¿Qué quieres hacer?" />
                  <div
                    role="radiogroup"
                    aria-label="Tipo de movimiento"
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <TarjetaTipo
                      activa={esTraslado}
                      titulo="Trasladar a otro lugar"
                      detalle="El activo sigue en la empresa, en otra ubicación"
                      onClick={() => setTipo('TRASLADO')}
                    >
                      <VscArrowSwap className="h-4 w-4" />
                    </TarjetaTipo>
                    <TarjetaTipo
                      activa={!esTraslado}
                      peligro
                      titulo="Dar de baja"
                      detalle="Sale del inventario: vendido, donado o dañado"
                      onClick={() => setTipo('BAJA')}
                    >
                      <VscTrash className="h-4 w-4" />
                    </TarjetaTipo>
                  </div>
                </section>

                <section className="space-y-4">
                  <Numero n={3} titulo="Detalles" />

                  {esTraslado ? (
                    <>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <p className="mb-1.5 block text-xs font-bold text-black dark:text-white">Sale de</p>
                          {activo.lugar_id ? (
                            <p className="campo flex items-center font-semibold">
                              {activo.lugar_nombre || 'Sin ubicación'}
                            </p>
                          ) : (
                            <select
                              aria-label="Lugar de origen"
                              value={origenManual}
                              onChange={(e) => setOrigenManual(e.target.value)}
                              className="campo"
                            >
                              <option value="">-- Seleccionar origen --</option>
                              {lugares.map((l) => (
                                <option key={l.id} value={l.id}>
                                  {l.nombre} ({l.inicial})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">
                            Se traslada a <span className="text-red-500">*</span>
                          </label>
                          <select
                            aria-label="Lugar de destino"
                            value={destinoId}
                            onChange={(e) => setDestinoId(e.target.value)}
                            required
                            className="campo"
                          >
                            <option value="">-- Seleccionar destino --</option>
                            {lugares
                              .filter((l) => String(l.id) !== origenId)
                              .map((l) => (
                                <option key={l.id} value={l.id}>
                                  {l.nombre} ({l.inicial})
                                </option>
                              ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <p className="mb-1.5 block text-xs font-bold text-black dark:text-white">Queda como</p>
                        <SegmentedSwitch
                          aria-label="Estado resultante"
                          value={estadoTraslado}
                          onChange={setEstadoTraslado}
                          options={ESTADOS_TRASLADO.map((e) => ({ value: e.valor, label: e.titulo }))}
                        />
                        {detalleTraslado && (
                          <p className="mt-1.5 text-[11px] text-body-color dark:text-body-color-dark">
                            {detalleTraslado}
                          </p>
                        )}
                        {esVehiculo && estadoTraslado === 'DESUSO' && (
                          <p className="mt-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                            Una camioneta en desuso deja de aparecer en el módulo Vehículos.
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      {!activo.lugar_id && (
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">
                            Lugar donde estaba <span className="text-red-500">*</span>
                          </label>
                          <select
                            aria-label="Lugar donde estaba"
                            value={origenManual}
                            onChange={(e) => setOrigenManual(e.target.value)}
                            className="campo"
                          >
                            <option value="">-- Seleccionar lugar --</option>
                            {lugares.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.nombre} ({l.inicial})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div>
                        <p className="mb-1.5 block text-xs font-bold text-black dark:text-white">Motivo de la baja</p>
                        <SegmentedSwitch
                          aria-label="Motivo de la baja"
                          value={motivoBaja}
                          onChange={setMotivoBaja}
                          options={MOTIVOS_BAJA.map((m) => ({ value: m.valor, label: m.titulo }))}
                        />
                      </div>
                      <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-[11px] text-amber-700 dark:text-amber-400">
                        No necesita lugar de destino. El activo sale del inventario en servicio
                        {esVehiculo ? ' y deja de aparecer en todo el módulo Vehículos' : ''}.
                      </div>
                    </>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">
                        Fecha <span className="text-red-500">*</span>
                      </label>
                      <input
                        aria-label="Fecha del movimiento"
                        type="date"
                        value={fecha}
                        onChange={(e) => setFecha(e.target.value)}
                        required
                        className="campo"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">
                        Responsable <span className="text-red-500">*</span>
                      </label>
                      <input
                        aria-label="Responsable"
                        type="text"
                        value={responsable}
                        onChange={(e) => setResponsable(e.target.value)}
                        placeholder="Nombre completo..."
                        required
                        className="campo"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">Observaciones</label>
                    <textarea
                      aria-label="Observaciones"
                      rows={3}
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      placeholder={
                        esTraslado
                          ? 'Detalles del transporte, guía de remisión o motivo del traslado...'
                          : 'Comprador o destinatario, monto, documento de respaldo o motivo de la baja...'
                      }
                      className="campo resize-none p-3"
                    ></textarea>
                  </div>
                </section>

                <div className="flex justify-end gap-3 border-t border-stroke pt-4 dark:border-stroke-dark">
                  <Boton type="button" onClick={() => navigate('/admin/movimientos')} variante="secondary">
                    Cancelar
                  </Boton>
                  <Boton type="submit" variante={esTraslado ? 'primary' : 'danger'}>
                    {esTraslado ? <VscArrowSwap className="h-4 w-4" /> : <VscTrash className="h-4 w-4" />}
                    <span>{esTraslado ? 'Guardar traslado' : 'Dar de baja'}</span>
                  </Boton>
                </div>
              </>
            )}
          </form>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmando}
        title="Dar de baja el activo"
        message={`¿Confirmas que "${activo?.nombre ?? ''}" queda como ${tituloBaja}? Saldrá del inventario en servicio${
          esVehiculo ? ' y de todo el módulo Vehículos' : ''
        } y no se podrá volver a mover desde esta pantalla.`}
        confirmText="Sí, dar de baja"
        confirmVariant="danger"
        onConfirm={guardar}
        onCancel={() => setConfirmando(false)}
      />
    </div>
  );
};
