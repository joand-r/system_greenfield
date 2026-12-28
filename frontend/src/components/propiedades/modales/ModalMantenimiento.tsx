import { CuandoToca, EstadoTareaCelda } from '../equipos/CuandoToca';
import React, { useState } from 'react';
import { VscTools } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { SegmentedSwitch } from '../../ui/SegmentedSwitch';
import { Selector, PieModal, EditorLineas, lineasValidas, type LineaForm } from '../comunes';
import { useToast } from '../../../contexts/ToastContext';
import { usePropiedades } from '../../../services/propiedades/usePropiedades';
import { esTanque, estadoTareas, lecturaActual } from '../../../services/propiedades/store';
import { cant } from '../dominio/format';
import { hoyISO } from '../../../utils/fecha';
import { detalleResultado, evaluarTarea } from '../equipos/plazosMantenimiento';
import { InsigniaResultado } from '../equipos/HistorialMantenimiento';
import type { PlanTarea } from '../types';

export const ModalMantenimiento: React.FC<{ equipoId?: number; tareaId?: number; onClose: () => void }> = ({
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
  const depositos = q
    ? p.e.depositos.filter((d) => d.propiedadId === q.propiedadId && d.activo && !esTanque(p.e, d))
    : [];

  const [man, setMan] = useState(() => {
    const inicial = {
      fecha: hoyISO(),
      tipo: 'preventivo' as 'preventivo' | 'correctivo',
      lectura: equipoId
        ? String(
            lecturaActual(
              p.e,
              p.e.equipos.find((x) => x.id === equipoId)!,
            ),
          )
        : '',
      tallerId: '',
      descripcion: '',
      tareaIds: [] as number[],
      lineas: [] as LineaForm[],
      depositoId: '',
    };
    return inicial;
  });

  const insumosCatalogo = p.e.items
    .filter((i) => i.activo && i.clase === 'consumible')
    .map((i) => ({
      id: i.id,
      nombre: i.nombre,
      unidad: p.lista(i.unidadId).toLowerCase(),
      sublabel: p.lista(i.categoriaId),
    }));
  const equipos = p.e.equipos.filter((x) => p.enAlcance(x.propiedadId) && x.estado !== 'baja');

  const alElegirEquipo = (v: string) => {
    const nuevo = p.e.equipos.find((x) => x.id === Number(v));
    const dep = nuevo
      ? p.e.depositos.filter((d) => d.propiedadId === nuevo.propiedadId && d.activo && !esTanque(p.e, d))
      : [];
    setEqId(v);
    setMan({
      ...man,
      lectura: nuevo ? String(lecturaActual(p.e, nuevo)) : '',
      tareaIds: [],
      lineas: [],
      descripcion: '',
      depositoId: dep.length === 1 ? String(dep[0].id) : '',
    });
  };

  const alternarTarea = (t: PlanTarea, marcar: boolean) => {
    const nombres = (ids: number[]) =>
      ids
        .map((x) => p.e.planTareas.find((o) => o.id === x)?.nombre)
        .filter(Boolean)
        .join(', ');
    const tareaIds = marcar ? [...man.tareaIds, t.id] : man.tareaIds.filter((x) => x !== t.id);
    const descripcion =
      !man.descripcion.trim() || man.descripcion === nombres(man.tareaIds) ? nombres(tareaIds) : man.descripcion;
    setMan({ ...man, tareaIds, descripcion });
  };

  const [inicializado, setInicializado] = useState(false);
  if (!inicializado && tareaId != null && q) {
    const t = tareas.find((x) => x.tarea.id === tareaId)?.tarea;
    setInicializado(true);
    if (t) alternarTarea(t, true);
  }

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!q) return toast.warning('Falta el equipo', 'Elige el equipo al que se le hizo el mantenimiento');
    if (!man.descripcion.trim()) return toast.warning('Falta la descripción', 'Describe el trabajo que se hizo');
    const insumos = lineasValidas(man.lineas).map((l) => ({ itemId: l.itemId, cantidad: l.cantidad }));
    if (insumos.length && !man.depositoId)
      return toast.warning('Falta el depósito', 'Elige de qué depósito salen los insumos');
    const r = await p.a.registrarMantenimiento({
      equipoId: q.id,
      fecha: man.fecha,
      tipo: man.tipo,
      lectura: Number(man.lectura) || actual,
      tallerId: man.tallerId ? Number(man.tallerId) : null,
      descripcion: man.descripcion.trim(),
      tareaIds: man.tareaIds,
      insumos,
      depositoId: man.depositoId ? Number(man.depositoId) : null,
    });
    if (!r.ok) return toast.warning('Revisa el mantenimiento', r.error);
    toast.success('Mantenimiento registrado', insumos.length ? 'Los insumos ya salieron del almacén' : undefined);
    onClose();
  };

  return (
    <ModalBase
      isOpen
      titulo="Registrar mantenimiento"
      icono={VscTools}
      ancho="lg"
      onClose={onClose}
      onSubmit={guardar}
      pie={<PieModal onCancelar={onClose} texto="Guardar mantenimiento" />}
    >
      {equipoId == null ? (
        <CampoFormulario etiqueta="Equipo" requerido>
          <Selector
            value={eqId}
            onChange={alElegirEquipo}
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
          {equipoId == null && (
            <p className="-mt-2 text-[11px] text-body-color dark:text-body-color-dark">
              Lectura actual: {cant(actual)} {un}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Fecha" requerido>
              <input
                type="date"
                value={man.fecha}
                max={hoyISO()}
                onChange={(e) => setMan({ ...man, fecha: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Tipo" requerido>
              <SegmentedSwitch<'preventivo' | 'correctivo'>
                value={man.tipo}
                onChange={(v) => setMan({ ...man, tipo: v })}
                options={[
                  { value: 'preventivo', label: 'Preventivo' },
                  { value: 'correctivo', label: 'Correctivo' },
                ]}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta={`Lectura ${q.tipoMedidor === 'km' ? 'odómetro' : 'horómetro'} (${un})`}>
              <input
                type="number"
                min="0"
                step="any"
                value={man.lectura}
                onChange={(e) => setMan({ ...man, lectura: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Taller">
              <Selector
                value={man.tallerId}
                onChange={(v) => setMan({ ...man, tallerId: v })}
                placeholder="Ninguno (lo hicimos nosotros)"
                opciones={p.e.talleres.map((t) => ({ id: t.id, label: t.nombre }))}
              />
            </CampoFormulario>
          </div>
          <CampoFormulario etiqueta="Descripción" requerido>
            <input
              type="text"
              value={man.descripcion}
              maxLength={200}
              onChange={(e) => setMan({ ...man, descripcion: e.target.value })}
              className="campo"
              placeholder="Ej: Cambio de aceite de motor + filtros"
            />
          </CampoFormulario>
          {tareas.length > 0 && (
            <div className="space-y-2">
              <h3 className="border-b border-stroke pb-1.5 text-[11px] font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:text-body-color-dark">
                Tareas del plan realizadas <span className="font-normal normal-case">(reinician su contador)</span>
              </h3>
              {tareas.map((t) => (
                <label
                  key={t.tarea.id}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-stroke p-3 text-xs dark:border-stroke-dark"
                >
                  <input
                    type="checkbox"
                    checked={man.tareaIds.includes(t.tarea.id)}
                    onChange={(e) => alternarTarea(t.tarea, e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#06402B]"
                  />
                  <span>
                    <b className="text-black dark:text-white">{t.tarea.nombre}</b>{' '}
                    <span className="text-body-color dark:text-body-color-dark">
                      cada{' '}
                      {[
                        t.tarea.cadaValor != null ? `${cant(t.tarea.cadaValor)} ${un}` : null,
                        t.tarea.cadaDias != null ? `${t.tarea.cadaDias} días` : null,
                      ]
                        .filter(Boolean)
                        .join(' o ')}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <CuandoToca tarea={t} tipoMedidor={q?.tipoMedidor ?? 'horas'} ocultarCada />
                      <EstadoTareaCelda tarea={t} tipoMedidor={q?.tipoMedidor ?? 'horas'} />
                    </span>
                    {man.tareaIds.includes(t.tarea.id) &&
                      (() => {
                        const antes = t.ultima
                          ? { fecha: t.ultima.fecha, lectura: t.ultima.lectura }
                          : t.tarea.ultimaFecha || t.tarea.ultimaLectura != null
                            ? { fecha: t.tarea.ultimaFecha, lectura: t.tarea.ultimaLectura }
                            : null;
                        const r = evaluarTarea(t.tarea, antes, man.fecha, Number(man.lectura) || actual, un);
                        return r.veredicto === 'primera' ? null : (
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <b className="text-black dark:text-white">Esta vez</b>
                            <InsigniaResultado r={r} />
                            {detalleResultado(r) && (
                              <span className="text-[11px] text-body-color dark:text-body-color-dark">
                                {detalleResultado(r)}
                              </span>
                            )}
                          </span>
                        );
                      })()}
                  </span>
                </label>
              ))}
            </div>
          )}
          <div className="space-y-2">
            <h3 className="border-b border-stroke pb-1.5 text-[11px] font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:text-body-color-dark">
              Insumos usados{' '}
              <span className="font-normal normal-case">
                (los eliges tú; se descuentan del depósito como salida al equipo)
              </span>
            </h3>
            <CampoFormulario etiqueta="Descontar de" className="sm:max-w-xs">
              <Selector
                value={man.depositoId}
                onChange={(v) => setMan({ ...man, depositoId: v, lineas: [] })}
                placeholder="Elige el depósito"
                opciones={depositos.map((d) => ({ id: d.id, label: d.nombre }))}
              />
            </CampoFormulario>
            <EditorLineas
              lineas={man.lineas}
              onChange={(l) => setMan({ ...man, lineas: l })}
              items={insumosCatalogo}
              textoAgregar="Agregar insumo"
              textoVacio="Sin insumos del almacén."
              soloConStock
              textoSinDeposito="Elige primero el depósito del que se descuenta."
              disponible={man.depositoId ? (id) => p.stockDe(Number(man.depositoId), id) : undefined}
            />
          </div>
        </>
      )}
    </ModalBase>
  );
};
