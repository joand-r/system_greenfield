import React, { useMemo, useState } from 'react';
import { VscCheck, VscWarning } from 'react-icons/vsc';
import { CampoFormulario } from '../../ui/CampoFormulario';
import SearchableSelect from '../../ui/SearchableSelect';
import type { VehiculoControl } from '../types';
import { AvisoAlertas } from '../AvisoAlertas';
import type { CrearSolicitud, OpcionesSolicitud, UltimoMantenimiento } from './types';
import { NOMBRE_SERVICIO_MENOR } from './estados';
import { formatFecha } from '../../../utils/fecha';
import { Boton } from '../../ui/Boton';
import { Chip } from '../../ui/Controles';
import { useEnLinea } from '../../../offline/conexion';

interface Props {
  vehiculo: VehiculoControl;
  comercial?: string;
  ultima: UltimoMantenimiento | null;
  opciones: OpcionesSolicitud;
  enviando?: boolean;
  onEnviar: (d: CrearSolicitud) => void;
  onCancelar: () => void;
  textoEnviar?: string;
  notaAgenda?: string;
}

const Fijo: React.FC<{ etiqueta: string; valor: string }> = ({ etiqueta, valor }) => (
  <div>
    <p className="mb-1.5 text-xs font-bold text-black dark:text-white">{etiqueta}</p>
    <p className="rounded-xl bg-gray-light px-3.5 py-2.5 text-sm font-semibold text-black dark:bg-white/5 dark:text-white">
      {valor}
    </p>
  </div>
);

export const FormularioSolicitud: React.FC<Props> = ({
  vehiculo,
  comercial,
  ultima,
  opciones,
  enviando,
  onEnviar,
  onCancelar,
  textoEnviar = 'Enviar solicitud',
  notaAgenda = 'La fecha y hora del servicio las define el operador al reservar con el taller.',
}) => {
  const enLinea = useEnLinea();
  const [km, setKm] = useState(String(vehiculo.kilometraje_actual));
  const [rutinario, setRutinario] = useState(false);
  const [reparacion, setReparacion] = useState(false);
  const [menor, setMenor] = useState(false);
  const [taller, setTaller] = useState('');
  const [trabajos, setTrabajos] = useState<Record<string, string>>({});
  const [observaciones, setObservaciones] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});

  const seleccionados = Object.keys(trabajos);
  const repetidos = seleccionados
    .filter((id) => ultima?.tipos_ids?.some((t) => String(t) === id))
    .map((id) => opciones.tipos_mantenimiento.find((t) => String(t.id) === id)?.nombre)
    .filter(Boolean) as string[];
  const talleres = useMemo(
    () => opciones.talleres.map((t) => ({ id: t.id, label: t.nombre, sublabel: t.direccion || undefined })),
    [opciones],
  );

  const alternar = (id: string) =>
    setTrabajos((t) => {
      const { [id]: quitado, ...resto } = t;
      return quitado === undefined ? { ...t, [id]: '' } : resto;
    });

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (km === '' || !Number.isInteger(Number(km)) || Number(km) < 0) er.km = 'Indica el kilometraje (número entero).';
    else if (Number(km) < vehiculo.kilometraje_actual)
      er.km = `No puede ser menor al último registrado (${vehiculo.kilometraje_actual.toLocaleString('es-BO')} km).`;
    if (!rutinario && !reparacion && !menor) er.servicio = 'Elige el servicio que requieres.';
    if (!taller) er.taller = 'Elige el proveedor (taller).';
    if (!seleccionados.length) er.trabajos = 'Elige al menos un servicio a realizar.';
    setErrores(er);
    if (Object.keys(er).length) return;
    onEnviar({
      kilometraje: Number(km),
      es_rutinario: rutinario,
      es_reparacion: reparacion,
      es_menor: menor || undefined,
      taller_id: taller,
      observaciones: observaciones.trim() || undefined,
      detalles: seleccionados.map((id) => ({ tipo_mantenimiento_id: id, nota: trabajos[id].trim() || undefined })),
    });
  };

  return (
    <form onSubmit={enviar} className="space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Fijo etiqueta="Nombre del colaborador" valor={comercial || '—'} />
        <Fijo etiqueta="Placa del vehículo" valor={`${vehiculo.placa} · ${vehiculo.nombre}`} />
        <CampoFormulario
          etiqueta="Kilometraje"
          requerido
          error={errores.km}
          ayuda={`Último registrado: ${vehiculo.kilometraje_actual.toLocaleString('es-BO')} km`}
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
      </div>

      <CampoFormulario etiqueta="¿Qué servicio requiere programar?" requerido error={errores.servicio}>
        <div className="flex flex-wrap gap-2">
          {[
            {
              v: rutinario,
              t: 'Mantenimiento rutinario',
              alt: () => {
                setRutinario(!rutinario);
                setMenor(false);
              },
            },
            {
              v: reparacion,
              t: 'Reparación',
              alt: () => {
                setReparacion(!reparacion);
                setMenor(false);
              },
            },
            {
              v: menor,
              t: NOMBRE_SERVICIO_MENOR,
              alt: () => {
                setMenor(!menor);
                setRutinario(false);
                setReparacion(false);
              },
            },
          ].map((o) => (
            <Chip
              activo={o.v}
              className="px-4 py-2"
              key={o.t}
              type="button"
              onClick={() => {
                o.alt();
                setErrores({});
              }}
            >
              {o.t}
            </Chip>
          ))}
        </div>
        {menor && (
          <p
            role="status"
            className="mt-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300"
          >
            No necesita aprobación, hoja ni firma: pasa directo al taller y el operador registra el ingreso.
          </p>
        )}
      </CampoFormulario>

      <CampoFormulario etiqueta="Proveedor donde va a realizar el servicio" requerido error={errores.taller}>
        <SearchableSelect
          placeholder="Selecciona un taller..."
          value={taller}
          options={talleres}
          onChange={(v) => {
            setTaller(v);
            setErrores({});
          }}
        />
      </CampoFormulario>

      <AvisoAlertas alertas={vehiculo.alertas?.filter((a) => a.tipo === 'KM')} compacto />

      <div>
        <p className="mb-1.5 text-xs font-bold text-black dark:text-white">
          Servicios a realizar <span className="text-red-500">*</span>
        </p>
        {errores.trabajos && (
          <p className="mb-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400">{errores.trabajos}</p>
        )}
        <div className="flex flex-wrap gap-2">
          {opciones.tipos_mantenimiento.map((t) => {
            const sel = trabajos[String(t.id)] !== undefined;
            return (
              <Chip
                activo={sel}
                key={t.id}
                type="button"
                title={t.detalle || undefined}
                onClick={() => {
                  alternar(String(t.id));
                  setErrores({});
                }}
              >
                {t.nombre}
              </Chip>
            );
          })}
        </div>
        {repetidos.length > 0 && ultima && (
          <div
            role="status"
            className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
          >
            <VscWarning className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {repetidos.join(', ')} ya se hizo en el mantenimiento anterior (
              {ultima.kilometraje.toLocaleString('es-BO')} km, {formatFecha(ultima.fecha + 'T12:00:00')}). Puedes
              pedirlo, pero quedará el aviso en la solicitud.
            </span>
          </div>
        )}
        {seleccionados.length > 0 && (
          <div className="mt-3 space-y-2">
            {seleccionados.map((id) => (
              <div key={id} className="flex items-center gap-3">
                <span className="w-40 shrink-0 text-xs font-semibold text-black dark:text-white">
                  {opciones.tipos_mantenimiento.find((t) => String(t.id) === id)?.nombre}
                </span>
                <input
                  aria-label="Detalle (opcional): suspensión delantera, pastillas..."
                  className="campo"
                  placeholder="Detalle (opcional): suspensión delantera, pastillas..."
                  value={trabajos[id]}
                  onChange={(e) => setTrabajos((t) => ({ ...t, [id]: e.target.value }))}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <CampoFormulario etiqueta="Observaciones" ayuda="Otros detalles que el taller debe saber.">
        <textarea
          rows={4}
          className="campo resize-none"
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          placeholder="Ej: ruido al frenar, revisar ventilador del radiador..."
        />
      </CampoFormulario>

      <div className="rounded-xl border border-stroke p-3 text-xs dark:border-stroke-dark">
        <p className="text-[10px] font-bold uppercase text-gray-500">Última solicitud</p>
        <p className="mt-1 font-semibold text-black dark:text-white">
          {ultima
            ? `${ultima.servicio} · ${ultima.kilometraje.toLocaleString('es-BO')} km · ${ultima.proveedor || '—'} · ${formatFecha(ultima.fecha + 'T12:00:00')}`
            : 'Este vehículo no tiene mantenimientos anteriores.'}
        </p>
      </div>

      <p className="text-[11px] text-body-color dark:text-body-color-dark">
        {menor ? 'Servicio menor: no tiene fecha ni hoja; va directo al taller.' : notaAgenda}
      </p>

      <div className="flex items-center justify-between">
        <Boton type="button" onClick={onCancelar} variante="secondary">
          Cancelar
        </Boton>
        <Boton type="submit" cargando={enviando}>
          <VscCheck className="h-4 w-4" />
          {!enLinea ? 'Guardar para enviar' : menor ? 'Enviar servicio menor' : textoEnviar}
        </Boton>
      </div>
    </form>
  );
};
