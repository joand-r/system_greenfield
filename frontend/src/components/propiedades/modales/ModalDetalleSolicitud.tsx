import React, { useState } from 'react';
import { VscCheck, VscCircleSlash, VscComment, VscDiscard, VscSend } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { Boton } from '../../ui/Boton';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { Dato } from '../comunes';
import { ESTADOS_SOLICITUD, EtiquetasSolicitud, InsigniaSolicitud } from '../dominio/solicitudes';
import { useToast } from '../../../contexts/ToastContext';
import { usePropiedades } from '../../../services/propiedades/usePropiedades';
import { bs, cant, fechaCorta } from '../dominio/format';
import type { SolicitudMant } from '../types';

const PUNTO: Record<string, string> = {
  ok: 'bg-emerald-500',
  aviso: 'bg-amber-500',
  peligro: 'bg-red-500',
  info: 'bg-sky-500',
  violeta: 'bg-violet-500',
  neutro: 'bg-gray-400',
};

type Modo = null | 'cancelar' | 'reenviar' | 'aprobar' | 'observar' | 'rechazar';

const ACCION: Record<
  Exclude<Modo, null>,
  { titulo: string; etiqueta: string; requerido: boolean; ok: string; texto: string }
> = {
  aprobar: {
    titulo: 'Aprobar solicitud',
    etiqueta: 'Nota',
    requerido: false,
    ok: 'Solicitud aprobada',
    texto: 'Aprobar',
  },
  observar: {
    titulo: 'Observar solicitud',
    etiqueta: 'Observación',
    requerido: true,
    ok: 'Solicitud observada',
    texto: 'Observar',
  },
  rechazar: {
    titulo: 'Rechazar solicitud',
    etiqueta: 'Motivo',
    requerido: true,
    ok: 'Solicitud rechazada',
    texto: 'Rechazar',
  },
  reenviar: {
    titulo: 'Reenviar a Contabilidad',
    etiqueta: 'Respuesta',
    requerido: false,
    ok: 'Solicitud reenviada',
    texto: 'Reenviar',
  },
  cancelar: {
    titulo: 'Cancelar solicitud',
    etiqueta: '',
    requerido: false,
    ok: 'Solicitud cancelada',
    texto: 'Sí, cancelar',
  },
};

export const ModalDetalleSolicitud: React.FC<{ solicitud: SolicitudMant; onClose: () => void }> = ({
  solicitud: s,
  onClose,
}) => {
  const p = usePropiedades();
  const toast = useToast();
  const [modo, setModo] = useState<Modo>(null);
  const [nota, setNota] = useState('');
  const [monto, setMonto] = useState(String(s.montoEstimado || ''));
  const [error, setError] = useState('');
  const un = s.medidor === 'km' ? 'km' : 'h';
  const mia = p.yo.id != null && s.solicitanteId === p.yo.id;
  const sePuedeCancelar = mia && (s.estado === 'enviada' || s.estado === 'observada');
  const sePuedeReenviar = mia && s.estado === 'observada';
  const sePuedeRevisar = p.puede.aprobar && s.estado === 'enviada' && !mia;
  const hayAcciones = sePuedeCancelar || sePuedeReenviar || sePuedeRevisar;
  const hayMotivo = !!s.motivo && (s.estado === 'observada' || s.estado === 'rechazada' || s.estado === 'aprobada');

  const elegir = (m: Modo) => {
    setNota('');
    setError('');
    setModo(m);
  };
  const cerrarAccion = () => {
    setModo(null);
    setError('');
  };

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modo) return;
    const cfg = ACCION[modo];
    if (cfg.requerido && !nota.trim())
      return setError(modo === 'observar' ? 'Escribe la observación.' : 'Escribe el motivo.');
    const r =
      modo === 'cancelar'
        ? await p.a.cancelarSolicitud(s.id)
        : modo === 'reenviar'
          ? await p.a.reenviarSolicitud(s.id, nota.trim(), p.yo.nombre)
          : await p.a.resolverSolicitud(s.id, {
              accion: modo,
              motivo: nota.trim(),
              montoAprobado: modo === 'aprobar' ? (monto === '' ? null : Number(monto)) : null,
              usuario: p.yo.nombre,
            });
    if (!r.ok) return setError(r.error ?? 'No se pudo guardar');
    toast.success(cfg.ok);
    onClose();
  };

  return (
    <ModalBase
      isOpen
      titulo={s.numero}
      subtitulo={`${s.equipoCodigo} · ${s.equipo}`}
      icono={VscSend}
      ancho="lg"
      onClose={onClose}
      pie={
        <Boton type="button" variante="secondary" onClick={onClose}>
          Cerrar
        </Boton>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <InsigniaSolicitud estado={s.estado} />
        <EtiquetasSolicitud s={s} />
      </div>

      {hayAcciones && (
        <div className="flex flex-wrap gap-2">
          {sePuedeRevisar && (
            <Boton type="button" onClick={() => elegir('aprobar')}>
              <VscCheck className="h-4 w-4" />
              Aprobar
            </Boton>
          )}
          {sePuedeRevisar && (
            <Boton type="button" onClick={() => elegir('observar')}>
              <VscComment className="h-4 w-4" />
              Observar
            </Boton>
          )}
          {sePuedeRevisar && (
            <Boton type="button" variante="secondary" onClick={() => elegir('rechazar')}>
              <VscCircleSlash className="h-4 w-4" />
              Rechazar
            </Boton>
          )}
          {sePuedeReenviar && (
            <Boton type="button" onClick={() => elegir('reenviar')}>
              <VscSend className="h-4 w-4" />
              Responder y reenviar
            </Boton>
          )}
          {sePuedeCancelar && (
            <Boton type="button" variante="secondary" onClick={() => elegir('cancelar')}>
              <VscDiscard className="h-4 w-4" />
              Cancelar solicitud
            </Boton>
          )}
        </div>
      )}

      {hayMotivo && (
        <div
          className={`rounded-xl border p-3 text-xs ${s.estado === 'rechazada' ? 'border-red-500/40 bg-red-500/10' : s.estado === 'aprobada' ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-amber-500/40 bg-amber-500/10'}`}
        >
          <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">
            {s.estado === 'rechazada'
              ? 'Motivo del rechazo'
              : s.estado === 'aprobada'
                ? 'Nota de Contabilidad'
                : 'Observación de Contabilidad'}
          </p>
          <p className="text-sm text-black dark:text-white">{s.motivo}</p>
        </div>
      )}

      <div className="rounded-xl border border-stroke p-3 dark:border-stroke-dark">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">
          Qué se necesita
        </p>
        <p className="text-sm text-black dark:text-white">{s.descripcion}</p>
        {s.tareas.length > 0 && (
          <p className="mt-1.5 text-[11px] text-body-color dark:text-body-color-dark">
            Tareas del plan: {s.tareas.join(' · ')}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Dato etiqueta="Propiedad">{s.propiedad}</Dato>
        <Dato etiqueta="Fecha">{fechaCorta(s.fecha)}</Dato>
        <Dato etiqueta="Lectura">
          {cant(s.lectura)} {un}
        </Dato>
        <Dato etiqueta="Pedida por">{s.solicitante}</Dato>
        <Dato etiqueta="Taller">{s.taller || 'Sin definir'}</Dato>
        {s.montoEstimado > 0 && <Dato etiqueta="Monto estimado">{bs(s.montoEstimado)}</Dato>}
        {s.montoAprobado != null && <Dato etiqueta="Monto aprobado">{bs(s.montoAprobado)}</Dato>}
      </div>

      <div>
        <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">
          Cómo va
        </p>
        <ol className="relative space-y-4 border-l-2 border-stroke pl-5 dark:border-stroke-dark">
          {s.eventos.map((v, i) => (
            <li key={i} className="relative">
              <span
                className={`absolute -left-[1.72rem] top-1 h-3 w-3 rounded-full ring-4 ring-white dark:ring-[#2C2C2C] ${PUNTO[ESTADOS_SOLICITUD[v.estado].tono] ?? PUNTO.neutro}`}
              />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <b className="text-sm text-black dark:text-white">{ESTADOS_SOLICITUD[v.estado].etiqueta}</b>
                <span className="text-xs text-body-color dark:text-body-color-dark">{v.usuario}</span>
                <span className="text-[11px] text-body-color dark:text-body-color-dark">
                  {fechaCorta(v.cuando.slice(0, 10))} · {v.cuando.slice(11)}
                </span>
              </div>
              {v.nota && <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">{v.nota}</p>}
            </li>
          ))}
        </ol>
      </div>

      {modo && (
        <ModalBase
          isOpen
          titulo={ACCION[modo].titulo}
          subtitulo={`${s.numero} · ${s.equipoCodigo} · ${s.equipo}`}
          onClose={cerrarAccion}
          onSubmit={confirmar}
          pie={
            <>
              <Boton type="button" variante="secondary" onClick={cerrarAccion}>
                Cancelar
              </Boton>
              <Boton type="submit">
                <VscCheck className="h-4 w-4" />
                Confirmar
              </Boton>
            </>
          }
        >
          {modo === 'cancelar' ? (
            <p className="text-sm font-bold text-black dark:text-white">¿Cancelar la solicitud {s.numero}?</p>
          ) : (
            <>
              {modo === 'aprobar' && (
                <CampoFormulario etiqueta="Monto aprobado (Bs)">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="campo"
                    value={monto}
                    onChange={(e) => setMonto(e.target.value)}
                  />
                </CampoFormulario>
              )}
              <CampoFormulario etiqueta={ACCION[modo].etiqueta} requerido={ACCION[modo].requerido} error={error}>
                <textarea
                  rows={3}
                  maxLength={500}
                  className="campo resize-none"
                  value={nota}
                  onChange={(e) => {
                    setNota(e.target.value);
                    setError('');
                  }}
                />
              </CampoFormulario>
            </>
          )}
          {modo === 'cancelar' && error && (
            <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>
          )}
        </ModalBase>
      )}
    </ModalBase>
  );
};
