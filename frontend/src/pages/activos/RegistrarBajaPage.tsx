import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { VscArrowRight, VscInfo } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { StepperProgress } from '../../components/ui/Stepper';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SkeletonFormulario } from '../../components/ui/Skeleton';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import { hoyISO, horaAhora, formatFechaHoraTexto } from '../../utils/fecha';
import type { OpcionesFormulario, VehiculoControl } from '../../components/vehiculos/types';
import { ChecklistAccesorios, FotosActividad, SelectorVehiculo } from '../../components/vehiculos/registro';
import type { FotoItem } from '../../components/vehiculos/registro';

import { Boton } from '../../components/ui/Boton';
import { comoErrorApp } from '../../utils/errores';

const PASOS = [
  { id: 1, title: 'Camioneta' },
  { id: 2, title: 'Devolución' },
  { id: 3, title: 'Confirmar' },
];

const Dato: React.FC<{ etiqueta: string; valor?: React.ReactNode }> = ({ etiqueta, valor }) => (
  <div>
    <p className="text-[10px] font-bold uppercase text-gray-500">{etiqueta}</p>
    <p className="mt-0.5 text-sm font-semibold text-black dark:text-white">{valor || '—'}</p>
  </div>
);

export const RegistrarBajaPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [opciones, setOpciones] = useState<OpcionesFormulario | null>(null);
  const [paso, setPaso] = useState(0);
  const [vehiculo, setVehiculo] = useState<VehiculoControl | null>(null);
  const [km, setKm] = useState('');
  const [fecha, setFecha] = useState(hoyISO());
  const [hora, setHora] = useState(horaAhora());
  const [motivo, setMotivo] = useState('');
  const [accesorios, setAccesorios] = useState<Record<string, boolean | undefined>>({});
  const [observaciones, setObservaciones] = useState('');
  const [fotos, setFotos] = useState<FotoItem[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const volver = params.get('vehiculo')
    ? `/admin/panel/vehiculos/control/${params.get('vehiculo')}`
    : '/admin/panel/vehiculos/control';

  useEffect(() => {
    document.title = 'Dar de baja | Control Vehicular';
    vehiculoService
      .opciones()
      .then(setOpciones)
      .catch((e) => toast.error('Error', e.message || 'No se pudieron cargar las opciones'));
    const id = params.get('vehiculo');
    if (id) {
      vehiculoService
        .obtenerVehiculo(id)
        .then((v) => {
          if (!v.entrega_actual_id)
            toast.warning('Sin asignación', `${v.placa} no está asignada a nadie: no hay nada que dar de baja.`);
          else elegirVehiculo(v);
        })
        .catch(() => undefined);
    }
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [paso]);

  const elegirVehiculo = (v: VehiculoControl | null) => {
    setVehiculo(v);
    setKm(v ? String(v.kilometraje_actual) : '');
    setErrores({});
  };

  const accesoriosActa = useMemo(() => (opciones?.accesorios || []).filter((a) => a.en_acta), [opciones]);
  const bloqueo =
    vehiculo?.situacion === 'EN_PRESTAMO'
      ? 'tiene un préstamo abierto: registra primero su devolución.'
      : vehiculo?.situacion === 'EN_TALLER'
        ? 'está en el taller: registra primero su retorno.'
        : '';

  const validarPaso1 = () => {
    const e: Record<string, string> = {};
    if (!vehiculo) e.vehiculo = 'Busca y selecciona la camioneta.';
    else if (bloqueo) e.vehiculo = `${vehiculo.placa} ${bloqueo}`;
    if (km === '' || !Number.isInteger(Number(km)) || Number(km) < 0) e.km = 'Indica el kilometraje (número entero).';
    else if (vehiculo && Number(km) < vehiculo.kilometraje_actual)
      e.km = `No puede ser menor al último registrado (${vehiculo.kilometraje_actual.toLocaleString('es-BO')} km).`;
    if (!fecha) e.fecha = 'Indica la fecha.';
    if (!hora) e.hora = 'Indica la hora.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };
  const validarPaso2 = () => {
    const e: Record<string, string> = {};
    const faltan = accesoriosActa.filter((a) => accesorios[String(a.id)] === undefined).length;
    if (faltan) e.accesorios = `Faltan ${faltan} accesorios por marcar (Tiene / No tiene).`;
    if (fotos.length === 0) e.fotos = 'Sube al menos una foto de cómo se devuelve la camioneta.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const continuar = () => {
    if (paso === 0 && !validarPaso1()) return;
    if (paso === 1 && !validarPaso2()) return;
    setPaso((p) => p + 1);
  };

  const guardar = async () => {
    if (!vehiculo) return;
    showLoading('Registrando baja');
    try {
      const creada = await vehiculoService.crearBaja({
        activo_id: vehiculo.id,
        fecha,
        hora,
        kilometraje: Number(km),
        motivo: motivo.trim() || undefined,
        observaciones: observaciones.trim() || undefined,
        accesorios: accesoriosActa.map((a) => ({ accesorio_id: a.id, tiene: !!accesorios[String(a.id)] })),
        fotos: fotos.map((f) => f.url),
      });
      toast.success('Baja registrada', `${vehiculo.placa} ya está disponible para una nueva acta`);
      navigate(`/admin/panel/vehiculos/control/actividad/${creada.id}`, { replace: true });
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo registrar', e.message || 'Revisa los datos e intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  const faltan = accesoriosActa.filter((a) => accesorios[String(a.id)] === false).map((a) => a.nombre);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar a={volver} destino="Control Vehicular" />

      <div>
        <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Dar de baja</h1>
        <p className="text-xs text-body-color dark:text-body-color-dark">
          La persona devuelve la camioneta y termina su asignación. Después queda disponible para una nueva acta de
          entrega.
        </p>
      </div>

      <div className="tarjeta p-5 sm:p-6">
        <StepperProgress
          steps={PASOS}
          activeStep={paso}
          label={`Paso ${paso + 1} de ${PASOS.length} · ${PASOS[paso].title}`}
        />
      </div>

      <div className="rounded-3xl border border-stroke bg-gray-light/50 p-5 dark:border-stroke-dark dark:bg-white/[0.02] sm:p-6">
        {!opciones ? (
          <SkeletonFormulario campos={6} />
        ) : (
          <>
            {paso === 0 && (
              <div className="space-y-6">
                <CampoFormulario etiqueta="Camioneta (placa)" requerido error={errores.vehiculo}>
                  <SelectorVehiculo
                    value={vehiculo}
                    onChange={elegirVehiculo}
                    filtro={(v) => !!v.entrega_actual_id}
                    textoVacio="Ninguna camioneta asignada con esa búsqueda."
                    ayuda="Solo aparecen las camionetas que tienen un acta de entrega vigente."
                  />
                </CampoFormulario>

                {vehiculo && (
                  <div className="rounded-2xl border border-stroke bg-white p-5 dark:border-stroke-dark dark:bg-dark">
                    <p className="mb-3 text-sm font-bold text-black dark:text-white">Asignación que se cierra</p>
                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                      <Dato etiqueta="Responsable" valor={vehiculo.comercial_actual} />
                      <Dato etiqueta="Cargo" valor={vehiculo.asignado_cargo} />
                      <Dato etiqueta="Asignada desde" valor={formatFechaHoraTexto(vehiculo.asignado_desde)} />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <CampoFormulario
                    etiqueta="Kilometraje a la devolución"
                    requerido
                    error={errores.km}
                    ayuda={
                      vehiculo
                        ? `Último registrado: ${vehiculo.kilometraje_actual.toLocaleString('es-BO')} km`
                        : undefined
                    }
                  >
                    <input
                      type="number"
                      min={0}
                      className="campo"
                      value={km}
                      onChange={(e) => {
                        setKm(e.target.value);
                        setErrores({});
                      }}
                    />
                  </CampoFormulario>
                  <div className="grid grid-cols-2 gap-3">
                    <CampoFormulario etiqueta="Fecha" requerido error={errores.fecha}>
                      <input type="date" className="campo" value={fecha} onChange={(e) => setFecha(e.target.value)} />
                    </CampoFormulario>
                    <CampoFormulario etiqueta="Hora" requerido error={errores.hora}>
                      <input type="time" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} />
                    </CampoFormulario>
                  </div>
                </div>

                <CampoFormulario
                  etiqueta="Motivo de la baja"
                  ayuda="Por ejemplo: cambio de camioneta, desvinculación de la persona, camioneta vendida."
                >
                  <textarea
                    rows={3}
                    className="campo resize-none"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="Por qué se devuelve la camioneta..."
                  />
                </CampoFormulario>
              </div>
            )}

            {paso === 1 && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-black dark:text-white">Cómo se devuelve la camioneta</h3>
                  <Boton
                    type="button"
                    onClick={() => {
                      setAccesorios(Object.fromEntries(accesoriosActa.map((a) => [String(a.id), true])));
                      setErrores({});
                    }}
                    variante="secondary"
                    tamano="sm"
                  >
                    Marcar todos como "Tiene"
                  </Boton>
                </div>
                <ChecklistAccesorios
                  accesorios={accesoriosActa}
                  valores={accesorios}
                  onChange={(id, v) => {
                    setAccesorios((a) => ({ ...a, [id]: v }));
                    setErrores({});
                  }}
                  error={errores.accesorios}
                />
                <div>
                  {errores.fotos && (
                    <p className="mb-2 text-[11px] font-semibold text-red-600 dark:text-red-400">{errores.fotos}</p>
                  )}
                  <FotosActividad
                    fotos={fotos}
                    onChange={(f) => {
                      setFotos(f);
                      setErrores({});
                    }}
                    etiqueta="Fotos de la devolución"
                  />
                </div>
                <CampoFormulario
                  etiqueta="Observaciones"
                  ayuda="Daños, faltantes o cualquier detalle del estado en que se devuelve."
                >
                  <textarea
                    rows={3}
                    className="campo resize-none"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Observaciones de la devolución..."
                  />
                </CampoFormulario>
              </div>
            )}

            {paso === 2 && vehiculo && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-black dark:text-white">Confirma la baja</h3>
                  <p className="mt-1 text-xs text-body-color dark:text-body-color-dark">
                    Revisa que todo esté correcto antes de registrar.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-5 rounded-2xl border border-stroke bg-white p-5 dark:border-stroke-dark dark:bg-dark sm:grid-cols-3">
                  <Dato etiqueta="Camioneta" valor={`${vehiculo.placa} · ${vehiculo.nombre}`} />
                  <Dato etiqueta="Devuelve" valor={vehiculo.comercial_actual} />
                  <Dato etiqueta="Kilometraje" valor={`${Number(km).toLocaleString('es-BO')} km`} />
                  <Dato etiqueta="Fecha y hora" valor={formatFechaHoraTexto(fecha, hora)} />
                  <Dato etiqueta="Motivo" valor={motivo} />
                  <Dato etiqueta="Fotos" valor={String(fotos.length)} />
                  <Dato etiqueta="Observaciones" valor={observaciones} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="tarjeta p-4 text-center">
                    <p className="text-2xl font-bold text-emerald-600">
                      {accesoriosActa.filter((a) => accesorios[String(a.id)]).length}
                    </p>
                    <p className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">
                      Accesorios devueltos
                    </p>
                  </div>
                  <div className="tarjeta p-4 text-center">
                    <p className={`text-2xl font-bold ${faltan.length ? 'text-red-600' : 'text-emerald-600'}`}>
                      {faltan.length}
                    </p>
                    <p className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">
                      {faltan.length ? `Faltan: ${faltan.join(', ')}` : 'No falta ninguno'}
                    </p>
                  </div>
                </div>
                <p className="flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-xs text-body-color dark:bg-white/5 dark:text-body-color-dark">
                  <VscInfo className="mt-0.5 h-4 w-4 shrink-0" />
                  {vehiculo.comercial_actual} queda sin camioneta asignada y {vehiculo.placa} pasa a estar disponible
                  para una nueva acta de entrega.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between">
        <Boton
          type="button"
          onClick={() => (paso === 0 ? navigate(volver) : setPaso((p) => p - 1))}
          variante="secondary"
        >
          {paso === 0 ? 'Cancelar' : 'Regresar'}
        </Boton>
        {paso < PASOS.length - 1 ? (
          <Boton type="button" onClick={continuar} disabled={!opciones}>
            Continuar
            <VscArrowRight className="h-4 w-4" />
          </Boton>
        ) : (
          <Boton type="button" onClick={guardar}>
            Guardar
          </Boton>
        )}
      </div>
    </div>
  );
};

export default RegistrarBajaPage;
