import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { VscArrowRight, VscInfo } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { StepperProgress } from '../../../components/ui/Stepper';
import { CampoFormulario } from '../../../components/ui/CampoFormulario';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { SkeletonFormulario } from '../../../components/ui/Skeleton';
import { useLoading } from '../../../contexts/LoadingContext';
import { useToast } from '../../../contexts/ToastContext';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { informacionVehicularService } from '../../../services/vehiculos/informacionVehicular.service';
import { hoyISO, horaAhora } from '../../../utils/fecha';
import type { OpcionesFormulario, VehiculoControl } from '../../../components/vehiculos/types';
import { ChecklistAccesorios, FotosActividad, SelectorVehiculo } from '../../../components/vehiculos/registro';
import type { FotoItem } from '../../../components/vehiculos/registro';
import {
  FichaPersonaActa,
  ResumenEntrega,
  generarActaEntregaPdf,
  nombreArchivoActa,
} from '../../../components/vehiculos/acta';
import type { DatosPersonaActa } from '../../../components/vehiculos/acta';
import { Boton } from '../../../components/ui/Boton';
import { comoErrorApp } from '../../../utils/errores';

const PASOS = [
  { id: 1, title: 'Camioneta y persona' },
  { id: 2, title: 'Accesorios' },
  { id: 3, title: 'Fotos' },
  { id: 4, title: 'Confirmar' },
];

export const RegistrarEntregaPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [opciones, setOpciones] = useState<OpcionesFormulario | null>(null);
  const [paso, setPaso] = useState(0);

  const [vehiculo, setVehiculo] = useState<VehiculoControl | null>(null);
  const [persona, setPersona] = useState('');
  const [ficha, setFicha] = useState<DatosPersonaActa>({ ci: '', cargo: '', zona: '' });
  const [km, setKm] = useState('');
  const [capacidad, setCapacidad] = useState('1000');
  const [fecha, setFecha] = useState(hoyISO());
  const [hora, setHora] = useState(horaAhora());

  const [accesorios, setAccesorios] = useState<Record<string, boolean | undefined>>({});
  const [funcionamiento, setFuncionamiento] = useState(true);
  const [sinDanos, setSinDanos] = useState(true);
  const [observaciones, setObservaciones] = useState('');
  const [fotos, setFotos] = useState<FotoItem[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const volver = params.get('vehiculo')
    ? `/admin/panel/vehiculos/control/${params.get('vehiculo')}`
    : '/admin/panel/vehiculos/control';

  useEffect(() => {
    document.title = 'Acta de entrega | Control Vehicular';
    vehiculoService
      .opciones()
      .then(setOpciones)
      .catch((e) => toast.error('Error', e.message || 'No se pudieron cargar las opciones'));
    const id = params.get('vehiculo');
    if (id) {
      vehiculoService
        .obtenerVehiculo(id)
        .then((v) => {
          if (!v.disponible_acta) {
            toast.warning(
              'Camioneta no disponible',
              v.entrega_actual_id
                ? `${v.placa} ya está asignada a ${v.comercial_actual}: primero hay que darla de baja.`
                : `${v.placa} no está disponible (taller o préstamo abierto).`,
            );
            return;
          }
          elegirVehiculo(v);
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
    setCapacidad(v?.tipo_vehiculo?.toLowerCase().includes('moto') ? '150' : '1000');
    setErrores({});
  };

  const personas = useMemo(
    () =>
      (opciones?.personal || [])
        .filter((p) => !p.vehiculo_asignado)
        .map((p) => ({ id: p.id, label: p.nombre, sublabel: [p.cargo, p.departamento].filter(Boolean).join(' · ') })),
    [opciones],
  );
  const conCamioneta = (opciones?.personal || []).filter((p) => p.vehiculo_asignado).length;

  const elegirPersona = (id: string) => {
    setPersona(id);
    const p = opciones?.personal.find((x) => String(x.id) === id);
    setFicha({ ci: p?.ci ?? '', cargo: p?.cargo ?? '', zona: p?.zona ?? '' });
    setErrores({});
  };

  const accesoriosActa = useMemo(() => (opciones?.accesorios || []).filter((a) => a.en_acta), [opciones]);
  const nombrePersona = personas.find((p) => String(p.id) === persona)?.label ?? '';

  const validarPaso1 = () => {
    const e: Record<string, string> = {};
    if (!vehiculo) e.vehiculo = 'Busca y selecciona la camioneta.';
    if (!persona) e.persona = 'Selecciona a quién se entrega.';
    if (persona) {
      if (!ficha.ci.trim()) e.ci = 'Indica la C.I.';
      if (!ficha.cargo.trim()) e.cargo = 'Indica el cargo.';
      if (!ficha.zona.trim()) e.zona = 'Indica la zona asignada.';
    }
    if (km === '' || !Number.isInteger(Number(km)) || Number(km) < 0) e.km = 'Indica el kilometraje (número entero).';
    else if (vehiculo && Number(km) < vehiculo.kilometraje_actual)
      e.km = `No puede ser menor al último registrado (${vehiculo.kilometraje_actual.toLocaleString('es-BO')} km).`;
    if (!Number.isInteger(Number(capacidad)) || Number(capacidad) <= 0)
      e.capacidad = 'Indica la capacidad máxima en kg.';
    if (!fecha) e.fecha = 'Indica la fecha.';
    if (!hora) e.hora = 'Indica la hora.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };
  const validarPaso2 = () => {
    const faltan = accesoriosActa.filter((a) => accesorios[String(a.id)] === undefined).length;
    setErrores(faltan ? { accesorios: `Faltan ${faltan} accesorios por marcar (Tiene / No tiene).` } : {});
    return faltan === 0;
  };
  const validarPaso3 = () => {
    setErrores(
      fotos.length === 0
        ? { fotos: 'Sube al menos una foto o PDF: el acta declara un registro fotográfico adjunto.' }
        : {},
    );
    return fotos.length > 0;
  };

  const continuar = () => {
    if (paso === 0 && !validarPaso1()) return;
    if (paso === 1 && !validarPaso2()) return;
    if (paso === 2 && !validarPaso3()) return;
    setPaso((p) => p + 1);
  };

  const guardar = async () => {
    if (!vehiculo) return;
    showLoading('Registrando acta de entrega');
    try {
      const creada = await vehiculoService.crearEntrega({
        activo_id: vehiculo.id,
        personal_id: persona,
        fecha,
        hora,
        kilometraje: Number(km),
        ci: ficha.ci.trim(),
        cargo: ficha.cargo.trim(),
        zona: ficha.zona.trim(),
        capacidad_carga_kg: Number(capacidad),
        accesorios: accesoriosActa.map((a) => ({ accesorio_id: a.id, tiene: !!accesorios[String(a.id)] })),
        cond_funcionamiento: funcionamiento,
        cond_sin_danos: sinDanos,
        observaciones: observaciones.trim() || undefined,
        fotos: fotos.map((f) => f.url),
      });

      let archivada = true;
      try {
        const blob = await generarActaEntregaPdf(creada);
        const archivo = new File(
          [blob],
          `${nombreArchivoActa(creada)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')}.pdf`,
          { type: 'application/pdf' },
        );
        await informacionVehicularService.subir(vehiculo.id, {
          nombre: `Acta de entrega - ${creada.receptor_nombre}`,
          archivo,
          actividad_id: creada.id,
        });
      } catch {
        archivada = false;
      }
      toast.success(
        'Acta registrada',
        `${creada.codigo} · ${vehiculo.placa} asignada a ${creada.receptor_nombre}. Imprímela, haz que la firmen y sube el acta firmada.`,
      );
      if (!archivada)
        toast.warning(
          'Acta sin archivar',
          'No se pudo guardar el PDF en Información Vehicular. Descárgalo desde el acta y súbelo allí.',
        );
      navigate(`/admin/panel/vehiculos/control/actividad/${creada.id}`, { replace: true });
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo registrar', e.message || 'Revisa los datos e intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar a={volver} destino="Control Vehicular" />

      <div>
        <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Acta de entrega</h1>
        <p className="text-xs text-body-color dark:text-body-color-dark">
          Asigna una camioneta disponible a una persona de Personal que todavía no tiene una.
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
                    filtro={(v) => !!v.disponible_acta}
                    textoVacio="Ninguna camioneta disponible con esa búsqueda."
                    ayuda="Solo aparecen las disponibles: sin responsable, sin préstamo abierto y fuera del taller."
                  />
                </CampoFormulario>

                <CampoFormulario
                  etiqueta="Se entrega a"
                  requerido
                  error={errores.persona}
                  ayuda={
                    conCamioneta ? `${conCamioneta} persona(s) ya tienen camioneta y no aparecen aquí.` : undefined
                  }
                >
                  <SearchableSelect
                    placeholder="Selecciona a una persona de Personal..."
                    value={persona}
                    options={personas}
                    onChange={elegirPersona}
                  />
                </CampoFormulario>

                {persona && (
                  <FichaPersonaActa
                    value={ficha}
                    onChange={(c) => {
                      setFicha((f) => ({ ...f, ...c }));
                      setErrores({});
                    }}
                    errores={errores}
                  />
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <CampoFormulario
                    etiqueta="Kilometraje al momento de la entrega"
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
                      placeholder="Ej: 92500"
                    />
                  </CampoFormulario>
                  <CampoFormulario
                    etiqueta="Capacidad máxima de carga (kg)"
                    requerido
                    error={errores.capacidad}
                    ayuda="Se imprime en el acta con su límite operativo del 90 %."
                  >
                    <input
                      type="number"
                      min={1}
                      className="campo"
                      value={capacidad}
                      onChange={(e) => {
                        setCapacidad(e.target.value);
                        setErrores({});
                      }}
                    />
                  </CampoFormulario>
                  <CampoFormulario etiqueta="Fecha de entrega" requerido error={errores.fecha}>
                    <input type="date" className="campo" value={fecha} onChange={(e) => setFecha(e.target.value)} />
                  </CampoFormulario>
                  <CampoFormulario etiqueta="Hora" requerido error={errores.hora}>
                    <input type="time" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} />
                  </CampoFormulario>
                </div>
              </div>
            )}

            {paso === 1 && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-black dark:text-white">
                    Herramientas, accesorios y documentos
                  </h3>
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
                  <p className="mb-2 text-xs font-bold text-black dark:text-white">Condiciones de entrega</p>
                  <div className="space-y-2 rounded-2xl border border-stroke bg-white p-4 dark:border-stroke-dark dark:bg-dark">
                    {[
                      { v: funcionamiento, set: setFuncionamiento, t: 'En condiciones adecuadas de funcionamiento' },
                      { v: sinDanos, set: setSinDanos, t: 'Sin daños visibles' },
                    ].map((c) => (
                      <label
                        key={c.t}
                        className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-black dark:text-white"
                      >
                        <input
                          type="checkbox"
                          checked={c.v}
                          onChange={(e) => c.set(e.target.checked)}
                          className="h-4 w-4 accent-primary"
                        />
                        {c.t}
                      </label>
                    ))}
                    <p className="text-[11px] text-body-color dark:text-body-color-dark">
                      "Con registro fotográfico adjunto" se marca solo cuando subes las fotos del siguiente paso.
                    </p>
                  </div>
                </div>

                <CampoFormulario etiqueta="Observaciones" ayuda="Si no escribes nada, el acta dice «Ninguna».">
                  <textarea
                    rows={3}
                    className="campo resize-none"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Detalles del estado de la camioneta al entregarla..."
                  />
                </CampoFormulario>
              </div>
            )}

            {paso === 2 && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-black dark:text-white">Fotos de cómo se entrega la camioneta</h3>
                <p className="-mt-2 text-xs text-body-color dark:text-body-color-dark">
                  Sugerencia: frente, parte trasera, ambos laterales, tablero con el kilometraje, interior y
                  herramientas (hasta 10).
                </p>
                {errores.fotos && (
                  <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{errores.fotos}</p>
                )}
                <FotosActividad
                  fotos={fotos}
                  onChange={(f) => {
                    setFotos(f);
                    setErrores({});
                  }}
                  etiqueta="Fotos o PDF de la entrega"
                />
              </div>
            )}

            {paso === 3 && vehiculo && (
              <div className="space-y-4">
                <ResumenEntrega
                  d={{
                    vehiculo,
                    persona: nombrePersona,
                    ci: ficha.ci,
                    cargo: ficha.cargo,
                    zona: ficha.zona,
                    kilometraje: Number(km),
                    capacidadKg: Number(capacidad),
                    fecha,
                    hora,
                    accesoriosTiene: accesoriosActa.filter((a) => accesorios[String(a.id)]).length,
                    accesoriosFaltan: accesoriosActa
                      .filter((a) => accesorios[String(a.id)] === false)
                      .map((a) => a.nombre),
                    funcionamiento,
                    sinDanos,
                    fotos: fotos.length,
                    observaciones,
                  }}
                />
                <p className="flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-xs text-body-color dark:bg-white/5 dark:text-body-color-dark">
                  <VscInfo className="mt-0.5 h-4 w-4 shrink-0" />
                  Al registrar se genera el acta en PDF. Imprímela, haz que la firme quien recibe y sube la foto o el
                  PDF firmado desde el detalle de la entrega.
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

export default RegistrarEntregaPage;
