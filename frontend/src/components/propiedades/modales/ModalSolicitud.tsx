import React, { useState } from 'react';
import { VscSend } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { SegmentedSwitch } from '../../ui/SegmentedSwitch';
import { Selector, PieModal, CampoNota } from '../comunes';
import { EstadoTareaCelda } from '../equipos/CuandoToca';
import { useToast } from '../../../contexts/ToastContext';
import { usePropiedades } from '../../../services/propiedades/usePropiedades';
import { estadoTareas, lecturaActual, solicitudAbiertaDeTarea } from '../../../services/propiedades/store';
import { cant } from '../dominio/format';

export const ModalSolicitud: React.FC<{ equipoId?: number; tareaId?: number; onClose: () => void }> = ({
  equipoId,
  tareaId,
  onClose,
}) => {
  const p = usePropiedades();
  const toast = useToast();
  const [eqId, setEqId] = useState(equipoId ? String(equipoId) : '');
  const q = p.e.equipos.find((x) => x.id === Number(eqId));
  const actual = q ? lecturaActual(p.e, q) : 0;
  const un = q?.tipoMedidor === 'km' ? 'km' : 'h';
  const tareas = q ? estadoTareas(p.e, q) : [];
  const equipos = p.e.equipos.filter((x) => p.enAlcance(x.propiedadId) && x.estado !== 'baja');

  const [f, setF] = useState(() => {
    const t = tareaId != null ? p.e.planTareas.find((x) => x.id === tareaId) : undefined;
    return {
      tipo: 'preventivo' as 'preventivo' | 'correctivo',
      urgencia: 'normal' as 'normal' | 'urgente',
      descripcion: t?.nombre ?? '',
      tareaIds: t ? [t.id] : ([] as number[]),
      tallerId: '',
      monto: '',
    };
  });

  const nombres = (ids: number[]) =>
    ids
      .map((x) => p.e.planTareas.find((o) => o.id === x)?.nombre)
      .filter(Boolean)
      .join(', ');
  const alternarTarea = (id: number, marcar: boolean) => {
    const tareaIds = marcar ? [...f.tareaIds, id] : f.tareaIds.filter((x) => x !== id);
    const descripcion =
      !f.descripcion.trim() || f.descripcion === nombres(f.tareaIds) ? nombres(tareaIds) : f.descripcion;
    setF({ ...f, tareaIds, descripcion });
  };

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!q) return toast.warning('Falta el equipo', 'Elige el equipo que necesita el mantenimiento');
    if (!f.descripcion.trim()) return toast.warning('Falta lo que se necesita', 'Describe el trabajo que se pide');
    const r = await p.a.crearSolicitud({
      equipoId: q.id,
      tipo: f.tipo,
      urgencia: f.urgencia,
      lectura: actual,
      descripcion: f.descripcion.trim(),
      tallerId: f.tallerId ? Number(f.tallerId) : null,
      montoEstimado: Number(f.monto) || 0,
      tareaIds: f.tareaIds,
      solicitanteId: p.yo.id ?? 0,
      solicitante: p.yo.nombre,
    });
    if (!r.ok) return toast.warning('Revisa la solicitud', r.error);
    toast.success('Solicitud enviada', 'Contabilidad la va a revisar');
    onClose();
  };

  return (
    <ModalBase
      isOpen
      titulo="Solicitar mantenimiento"
      icono={VscSend}
      ancho="lg"
      onClose={onClose}
      onSubmit={guardar}
      pie={<PieModal onCancelar={onClose} texto="Enviar solicitud" />}
    >
      {equipoId == null ? (
        <CampoFormulario etiqueta="Equipo" requerido>
          <Selector
            value={eqId}
            onChange={(v) => {
              setEqId(v);
              setF({ ...f, tareaIds: [], descripcion: '' });
            }}
            placeholder="Elige el equipo"
            opciones={equipos.map((x) => ({ id: x.id, label: `${x.codigo} · ${x.nombre}` }))}
          />
        </CampoFormulario>
      ) : (
        q && (
          <p className="rounded-xl bg-gray-light px-3 py-2 text-xs text-black dark:bg-white/5 dark:text-white">
            <b>{q.codigo}</b> · {q.nombre} — lectura actual {cant(actual)} {un}
          </p>
        )
      )}
      {q && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Tipo" requerido>
              <SegmentedSwitch<'preventivo' | 'correctivo'>
                value={f.tipo}
                onChange={(v) => setF({ ...f, tipo: v })}
                options={[
                  { value: 'preventivo', label: 'Preventivo' },
                  { value: 'correctivo', label: 'Correctivo' },
                ]}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Urgencia" requerido>
              <SegmentedSwitch<'normal' | 'urgente'>
                value={f.urgencia}
                onChange={(v) => setF({ ...f, urgencia: v })}
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'urgente', label: 'Urgente' },
                ]}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Taller sugerido">
              <Selector
                value={f.tallerId}
                onChange={(v) => setF({ ...f, tallerId: v })}
                placeholder="Sin definir"
                opciones={p.e.talleres.map((t) => ({ id: t.id, label: t.nombre }))}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Monto estimado (Bs)">
              <input
                type="number"
                min="0"
                step="any"
                value={f.monto}
                onChange={(e) => setF({ ...f, monto: e.target.value })}
                className="campo"
                placeholder="0"
              />
            </CampoFormulario>
          </div>
          {tareas.length > 0 && (
            <div className="space-y-2">
              <h3 className="border-b border-stroke pb-1.5 text-[11px] font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:text-body-color-dark">
                Tareas del plan
              </h3>
              {tareas.map((t) => {
                const abierta = solicitudAbiertaDeTarea(p.e, t.tarea.id);
                return (
                  <label
                    key={t.tarea.id}
                    className={`flex items-start gap-2.5 rounded-xl border border-stroke p-3 text-xs dark:border-stroke-dark ${abierta ? 'opacity-60' : 'cursor-pointer'}`}
                  >
                    <input
                      type="checkbox"
                      disabled={!!abierta}
                      checked={f.tareaIds.includes(t.tarea.id)}
                      onChange={(e) => alternarTarea(t.tarea.id, e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#06402B]"
                    />
                    <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                      <b className="text-black dark:text-white">{t.tarea.nombre}</b>
                      {abierta ? (
                        <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400">
                          Ya pedida · {abierta.numero}
                        </span>
                      ) : (
                        <EstadoTareaCelda tarea={t} tipoMedidor={q.tipoMedidor} />
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <CampoNota
            etiqueta="Qué se necesita"
            requerido
            value={f.descripcion}
            onChange={(v) => setF({ ...f, descripcion: v })}
            maxLength={500}
            filas={3}
            placeholder="Ej: Cambio de aceite y filtros"
          />
        </>
      )}
    </ModalBase>
  );
};
