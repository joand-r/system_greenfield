import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { VscArrowRight } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { StepperProgress } from '../../../components/ui/Stepper';
import { CampoFormulario } from '../../../components/ui/CampoFormulario';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { SkeletonFormulario } from '../../../components/ui/Skeleton';
import { useLoading } from '../../../contexts/LoadingContext';
import { useToast } from '../../../contexts/ToastContext';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { hoyISO, horaAhora } from '../../../utils/fecha';
import { MAX_FOTOS_REVISION, TIPOS_REGISTRABLES, getTipoActividad } from '../../../components/vehiculos/tipos';
import type { OpcionesFormulario, TipoActividad, VehiculoControl } from '../../../components/vehiculos/types';
import {
  CamposPeriodo,
  ChecklistAccesorios,
  DanioTercero,
  FotosActividad,
  ResumenActividad,
  SelectorTipoActividad,
  SelectorVehiculo,
  SeccionConductor,
} from '../../../components/vehiculos/registro';
import type { DatosConductor, DatosDanio, FotoItem, Periodo } from '../../../components/vehiculos/registro';
import { Boton } from '../../../components/ui/Boton';
import { comoErrorApp } from '../../../utils/errores';

const PASOS = [
  { id: 1, title: 'Datos' },
  { id: 2, title: 'Detalle' },
  { id: 3, title: 'Confirmar' },
];

const TIPOS_VALIDOS: TipoActividad[] = TIPOS_REGISTRABLES.map((t) => t.value);

export const RegistrarActividadVehicularPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [opciones, setOpciones] = useState<OpcionesFormulario | null>(null);
  const [paso, setPaso] = useState(0);

  const tipoInicial = params.get('tipo') as TipoActividad | null;
  const [tipo, setTipo] = useState<TipoActividad | ''>(
    tipoInicial && TIPOS_VALIDOS.includes(tipoInicial) ? tipoInicial : '',
  );
  const [vehiculo, setVehiculo] = useState<VehiculoControl | null>(null);
  const [persona, setPersona] = useState('');
  const [km, setKm] = useState('');
  const [motivo, setMotivo] = useState('');
  const [periodo, setPeriodo] = useState<Periodo>({
    fecha_inicio: hoyISO(),
    hora_inicio: horaAhora(),
    fecha_fin: '',
    hora_fin: '',
  });

  const [fotos, setFotos] = useState<FotoItem[]>([]);
  const [accesorios, setAccesorios] = useState<Record<string, boolean | undefined>>({});
  const [detalleRevision, setDetalleRevision] = useState('');

  const [lugar, setLugar] = useState('');
  const [conductor, setConductor] = useState<DatosConductor>({
    esComercial: true,
    nombre: '',
    licencia: '',
    licenciaFoto: [],
  });
  const [danio, setDanio] = useState<DatosDanio>({ abierto: false, tipo: '', descripcion: '', terceros: [] });

  const [errores, setErrores] = useState<Record<string, string>>({});

  useEffect(() => {
    document.title = 'Registrar actividad | Control Vehicular';
    if (params.get('tipo') === 'MANTENIMIENTO') {
      const v = params.get('vehiculo');
      navigate(`/admin/panel/vehiculos/control/mantenimiento/nuevo${v ? `?vehiculo=${v}` : ''}`, { replace: true });
      return;
    }
    vehiculoService
      .opciones()
      .then(setOpciones)
      .catch((e) => toast.error('Error', e.message || 'No se pudieron cargar las opciones'));
    const id = params.get('vehiculo');
    if (id)
      vehiculoService
        .obtenerVehiculo(id)
        .then(setVehiculo)
        .catch(() => undefined);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [paso]);

  const info = tipo ? getTipoActividad(tipo) : null;
  const personas = useMemo(
    () =>
      (opciones?.personal || []).map((p) => ({
        id: p.id,
        label: p.nombre,
        sublabel: [p.cargo, p.vehiculo_asignado && `con ${p.vehiculo_asignado}`].filter(Boolean).join(' · '),
      })),
    [opciones],
  );

  const accesoriosAplican = useMemo(
    () =>
      (opciones?.accesorios || []).filter(
        (a) => !a.tipo_vehiculo || (vehiculo?.tipo_vehiculo || '').toLowerCase() === a.tipo_vehiculo.toLowerCase(),
      ),
    [opciones, vehiculo],
  );

  const err = (k: string, m: string, e: Record<string, string>) => {
    e[k] = m;
  };

  const validarPaso1 = () => {
    const e: Record<string, string> = {};
    if (!tipo) err('tipo', 'Elige el tipo de actividad.', e);
    if (!vehiculo) err('vehiculo', 'Busca y selecciona el vehículo.', e);
    if (tipo === 'PRESTAMO' && !persona) err('persona', 'Selecciona a quién se presta el vehículo.', e);
    if (km === '' || Number(km) < 0 || !Number.isInteger(Number(km)))
      err('km', 'Indica el kilometraje (número entero).', e);
    else if (vehiculo && Number(km) < vehiculo.kilometraje_actual)
      err(
        'km',
        `No puede ser menor al último registrado (${vehiculo.kilometraje_actual.toLocaleString('es-BO')} km).`,
        e,
      );
    if (!periodo.fecha_inicio) err('fecha_inicio', 'Indica la fecha.', e);
    if (tipo === 'SINIESTRO') {
      if (!periodo.hora_inicio) err('hora_inicio', 'Indica la hora.', e);
      if (periodo.fecha_inicio > hoyISO()) err('fecha_inicio', 'No puede ser una fecha futura.', e);
      if (!lugar.trim()) err('lugar', 'Indica el lugar del siniestro.', e);
    } else if (tipo !== 'REVISION') {
      if (!periodo.hora_inicio) err('hora_inicio', 'Indica la hora.', e);
      if (periodo.fecha_fin && periodo.fecha_fin < periodo.fecha_inicio)
        err('fecha_fin', 'No puede ser anterior al inicio.', e);
      if (periodo.fecha_fin && !periodo.hora_fin) err('hora_fin', 'Indica la hora de fin.', e);
    }
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const validarPaso2 = () => {
    const e: Record<string, string> = {};
    if (tipo === 'REVISION') {
      const faltan = accesoriosAplican.filter((a) => accesorios[String(a.id)] === undefined).length;
      if (faltan) err('accesorios', `Faltan ${faltan} accesorios por marcar (Tiene / No tiene).`, e);
      if (!detalleRevision.trim())
        err('detalle_revision', 'Escribe el detalle de la revisión: la conclusión a la que llegaste.', e);
    }
    if (tipo === 'SINIESTRO') {
      if (conductor.esComercial && !vehiculo?.comercial_actual)
        err('conductor', 'Este vehículo no tiene responsable asignado: indica quién conducía.', e);
      if (!conductor.esComercial && !conductor.nombre.trim()) err('conductor', 'Indica el nombre del conductor.', e);
      if (!conductor.licencia.trim()) err('licencia', 'Indica el número de licencia.', e);
      if (danio.abierto) {
        if (!danio.tipo) err('danio_tipo', 'Elige público, privado o ambos.', e);
        if (!danio.descripcion.trim()) err('danio_descripcion', 'Describe el daño.', e);
        danio.terceros.forEach((t, i) => {
          if (!t.conductor_nombre.trim()) err(`t${i}c`, 'Requerido', e);
          if (!t.licencia.trim()) err(`t${i}l`, 'Requerido', e);
          if (!t.placa.trim()) err(`t${i}p`, 'Requerido', e);
        });
      }
    }
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const cambiarPeriodo = (c: Partial<Periodo>) => {
    setPeriodo((p) => ({ ...p, ...c }));
    setErrores({});
  };

  const continuar = () => {
    if (paso === 0 && !validarPaso1()) return;
    if (paso === 1 && !validarPaso2()) return;
    setPaso((p) => p + 1);
  };

  const guardar = async () => {
    if (!tipo || !vehiculo) return;
    showLoading('Registrando actividad');
    try {
      const base = {
        activo_id: vehiculo.id,
        personal_id: tipo === 'PRESTAMO' ? persona : undefined,
        kilometraje: Number(km),
        motivo: motivo.trim() || undefined,
        fotos: fotos.map((f) => f.url),
      };
      const fin = periodo.fecha_fin ? { fecha_fin: periodo.fecha_fin, hora_fin: periodo.hora_fin } : {};
      const inicio = { fecha_inicio: periodo.fecha_inicio, hora_inicio: periodo.hora_inicio };
      const creada =
        tipo === 'PRESTAMO'
          ? await vehiculoService.crearPrestamo({ ...base, ...inicio, ...fin })
          : tipo === 'SINIESTRO'
            ? await vehiculoService.crearSiniestro({
                ...base,
                fecha: periodo.fecha_inicio,
                hora: periodo.hora_inicio,
                lugar: lugar.trim(),
                conductor_es_comercial: conductor.esComercial,
                conductor_nombre: conductor.esComercial ? undefined : conductor.nombre.trim(),
                conductor_licencia: conductor.licencia.trim(),
                licencia_foto_url: conductor.licenciaFoto[0]?.url,
                danio_tercero: danio.abierto,
                danio_tipo: danio.abierto && danio.tipo ? danio.tipo : undefined,
                danio_descripcion: danio.abierto ? danio.descripcion.trim() : undefined,
                terceros: danio.abierto ? danio.terceros : [],
              })
            : await vehiculoService.crearRevision({
                ...base,
                fecha: periodo.fecha_inicio,
                accesorios: accesoriosAplican.map((a) => ({ accesorio_id: a.id, tiene: !!accesorios[String(a.id)] })),
                detalle: detalleRevision.trim(),
              });
      toast.success('Actividad registrada', `${creada.codigo} · ${info?.label}`);
      navigate(`/admin/panel/vehiculos/control/actividad/${creada.id}`, { replace: true });
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo registrar', e.message || 'Revisa los datos e intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  const resumen = () => ({
    tipo: tipo as TipoActividad,
    vehiculo: vehiculo!,
    comercial:
      tipo === 'PRESTAMO'
        ? personas.find((c) => String(c.id) === persona)?.label
        : (vehiculo?.comercial_actual ?? undefined),
    kilometraje: Number(km),
    motivo,
    fechaInicio: periodo.fecha_inicio,
    horaInicio: tipo === 'REVISION' ? undefined : periodo.hora_inicio,
    fechaFin: periodo.fecha_fin,
    horaFin: periodo.hora_fin,
    accesoriosTiene: accesoriosAplican.filter((a) => accesorios[String(a.id)]).length,
    accesoriosFaltan: accesoriosAplican.filter((a) => accesorios[String(a.id)] === false).map((a) => a.nombre),
    detalleRevision,
    fotos: fotos.length,
    lugar,
    conductor: conductor.esComercial ? (vehiculo?.comercial_actual ?? undefined) : conductor.nombre,
    licencia: conductor.licencia,
    danio: danio.abierto
      ? { tipo: danio.tipo || undefined, descripcion: danio.descripcion, terceros: danio.terceros.length }
      : undefined,
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar
        a={
          params.get('vehiculo')
            ? `/admin/panel/vehiculos/control/${params.get('vehiculo')}`
            : '/admin/panel/vehiculos/control'
        }
        destino="Control Vehicular"
      />

      <div>
        <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">
          {info ? info.accion : 'Registrar actividad vehicular'}
        </h1>
      </div>

      <div className="tarjeta px-5 py-3">
        <StepperProgress steps={PASOS} activeStep={paso} className="!gap-0" />
      </div>

      <div className="rounded-3xl border border-stroke bg-gray-light/50 p-5 dark:border-stroke-dark dark:bg-white/[0.02] sm:p-6">
        {!opciones ? (
          <SkeletonFormulario campos={6} />
        ) : (
          <>
            {paso === 0 && (
              <div className="space-y-6">
                <SelectorTipoActividad
                  value={tipo}
                  onChange={(t) => {
                    setTipo(t);
                    setErrores({});
                  }}
                  error={errores.tipo}
                />

                {tipo && (
                  <>
                    <CampoFormulario etiqueta="Vehículo (placa)" requerido error={errores.vehiculo}>
                      <SelectorVehiculo
                        value={vehiculo}
                        onChange={(v) => {
                          setVehiculo(v);
                          setKm(v ? String(v.kilometraje_actual) : '');
                          setAccesorios({});
                        }}
                      />
                    </CampoFormulario>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {tipo === 'PRESTAMO' ? (
                        <CampoFormulario etiqueta={info!.comercialLabel} requerido error={errores.persona}>
                          <SearchableSelect
                            placeholder="Selecciona una persona..."
                            value={persona}
                            options={personas}
                            onChange={(v) => {
                              setPersona(v);
                              setErrores({});
                            }}
                          />
                        </CampoFormulario>
                      ) : (
                        <CampoFormulario etiqueta="Responsable del vehículo">
                          <p className="campo flex items-center bg-gray-light text-body-color dark:bg-white/5 dark:text-body-color-dark">
                            {vehiculo
                              ? vehiculo.comercial_actual || 'Sin responsable asignado'
                              : 'Primero elige el vehículo'}
                          </p>
                        </CampoFormulario>
                      )}
                      <CampoFormulario etiqueta="Kilometraje" requerido error={errores.km}>
                        <input
                          type="number"
                          min={0}
                          className="campo"
                          value={km}
                          onChange={(e) => {
                            setKm(e.target.value);
                            setErrores({});
                          }}
                          placeholder="Ej: 41250"
                        />
                      </CampoFormulario>
                    </div>

                    {tipo === 'SINIESTRO' ? (
                      <>
                        <div className="grid grid-cols-2 gap-5">
                          <CampoFormulario etiqueta="Fecha del siniestro" requerido error={errores.fecha_inicio}>
                            <input
                              type="date"
                              className="campo"
                              max={hoyISO()}
                              value={periodo.fecha_inicio}
                              onChange={(e) => cambiarPeriodo({ fecha_inicio: e.target.value })}
                            />
                          </CampoFormulario>
                          <CampoFormulario etiqueta="Hora" requerido error={errores.hora_inicio}>
                            <input
                              type="time"
                              className="campo"
                              value={periodo.hora_inicio}
                              onChange={(e) => cambiarPeriodo({ hora_inicio: e.target.value })}
                            />
                          </CampoFormulario>
                        </div>
                        <CampoFormulario etiqueta="Lugar" requerido error={errores.lugar}>
                          <input
                            className="campo"
                            value={lugar}
                            onChange={(e) => {
                              setLugar(e.target.value);
                              setErrores({});
                            }}
                            placeholder=""
                          />
                        </CampoFormulario>
                      </>
                    ) : tipo === 'REVISION' ? (
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <CampoFormulario etiqueta="Fecha de la revisión" requerido error={errores.fecha_inicio}>
                          <input
                            type="date"
                            className="campo"
                            value={periodo.fecha_inicio}
                            onChange={(e) => cambiarPeriodo({ fecha_inicio: e.target.value })}
                          />
                        </CampoFormulario>
                      </div>
                    ) : (
                      <CamposPeriodo value={periodo} onChange={cambiarPeriodo} errores={errores} ayudaFin="" />
                    )}

                    <CampoFormulario
                      etiqueta={tipo === 'SINIESTRO' ? 'Qué ocurrió' : tipo === 'PRESTAMO' ? 'Nota' : 'Motivo'}
                    >
                      <textarea
                        rows={3}
                        className="campo resize-none"
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        placeholder=""
                      />
                    </CampoFormulario>
                  </>
                )}
              </div>
            )}

            {paso === 1 && tipo && (
              <div className="space-y-6">
                {(tipo === 'PRESTAMO' || tipo === 'TRASPASO') && (
                  <>
                    <h3 className="text-lg font-bold text-black dark:text-white">Fotos de partes</h3>
                    <FotosActividad fotos={fotos} onChange={setFotos} />
                  </>
                )}

                {tipo === 'SINIESTRO' && (
                  <>
                    <SeccionConductor
                      value={conductor}
                      onChange={(c) => {
                        setConductor((x) => ({ ...x, ...c }));
                        setErrores({});
                      }}
                      comercial={vehiculo?.comercial_actual ?? undefined}
                      errores={errores}
                    />
                    <FotosActividad fotos={fotos} onChange={setFotos} etiqueta="Fotos del siniestro" />
                    <DanioTercero
                      value={danio}
                      onChange={(c) => {
                        setDanio((x) => ({ ...x, ...c }));
                        setErrores({});
                      }}
                      errores={errores}
                    />
                  </>
                )}

                {tipo === 'REVISION' && (
                  <>
                    <ChecklistAccesorios
                      accesorios={accesoriosAplican}
                      valores={accesorios}
                      onChange={(id, v) => {
                        setAccesorios((a) => ({ ...a, [id]: v }));
                        setErrores({});
                      }}
                      error={errores.accesorios}
                    />
                    <FotosActividad fotos={fotos} onChange={setFotos} max={MAX_FOTOS_REVISION} />
                    <CampoFormulario
                      etiqueta="Detalle de la revisión"
                      requerido
                      error={errores.detalle_revision}
                      ayuda="Es la conclusión: qué encontraste y en qué estado quedó el vehículo."
                    >
                      <textarea
                        rows={4}
                        maxLength={2000}
                        className="campo resize-none"
                        value={detalleRevision}
                        onChange={(e) => {
                          setDetalleRevision(e.target.value);
                          setErrores({});
                        }}
                        placeholder="Ej: El vehículo está en buen estado general; se sugiere cambiar las llantas traseras en el próximo mantenimiento."
                      />
                    </CampoFormulario>
                  </>
                )}
              </div>
            )}

            {paso === 2 && tipo && vehiculo && <ResumenActividad d={resumen()} />}
          </>
        )}
      </div>

      <div className="flex items-center justify-between">
        <Boton
          type="button"
          onClick={() =>
            paso === 0
              ? navigate(
                  params.get('vehiculo')
                    ? `/admin/panel/vehiculos/control/${params.get('vehiculo')}`
                    : '/admin/panel/vehiculos/control',
                )
              : setPaso((p) => p - 1)
          }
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

export default RegistrarActividadVehicularPage;
