import React, { useCallback, useEffect, useState } from 'react';
import { VscAdd, VscCheck, VscCreditCard, VscEdit, VscOrganization } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import SearchableSelect from '../../components/ui/SearchableSelect';
import { useToast } from '../../contexts/ToastContext';
import { cajaConfigService } from '../../services/cajaChica.service';
import { bs } from '../../components/cajaChica/format';
import type { CajaConAprobadores, OpcionesConfig } from '../../components/cajaChica/types';
import { usePaginada } from '../../hooks/usePaginada';

interface FormCaja {
  nombre: string;
  lugarId: string;
  responsableId: string;
  fondo: string;
  activa: boolean;
}

const formVacio: FormCaja = { nombre: '', lugarId: '', responsableId: '', fondo: '', activa: true };

const leerMonto = (t: string): number => {
  const limpio = t.trim().replace(/\s/g, '');
  if (!limpio) return NaN;
  const normal = limpio.includes(',') ? limpio.replace(/\./g, '').replace(',', '.') : limpio;
  return /^\d+(\.\d{1,2})?$/.test(normal) ? Number(normal) : NaN;
};

/** Crear cajas chicas (Caja chica → Crear cajas chicas, también en Gestión): lugar, responsable y fondo de cada caja, sus aprobadores y el límite de aprobación */
export const CajasConfigPage: React.FC = () => {
  const toast = useToast();
  const [cajas, setCajas] = useState<CajaConAprobadores[]>([]);
  const [opciones, setOpciones] = useState<OpcionesConfig>({ lugares: [], personal: [] });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [limite, setLimite] = useState('');
  const [guardandoLimite, setGuardandoLimite] = useState(false);

  const [modal, setModal] = useState<{ id: number | null } | null>(null);
  const [form, setForm] = useState<FormCaja>(formVacio);
  const [guardando, setGuardando] = useState(false);

  const [aprobadoresDe, setAprobadoresDe] = useState<number | null>(null);
  const [nuevoAprobador, setNuevoAprobador] = useState('');

  const cargar = useCallback(async () => {
    try {
      const [cs, op, lim] = await Promise.all([cajaConfigService.cajas(), cajaConfigService.opciones(), cajaConfigService.montoAprobacion()]);
      setCajas(cs);
      setOpciones(op);
      setLimite(String(lim.valor).replace('.', ','));
      setError('');
    } catch (e: any) {
      setError(e?.message || 'No se pudieron cargar las cajas');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Crear cajas chicas | Caja chica';
    cargar();
  }, [cargar]);

  const abrirNueva = () => {
    setForm(formVacio);
    setModal({ id: null });
  };

  const abrirEditar = (c: CajaConAprobadores) => {
    setForm({ nombre: c.nombre, lugarId: String(c.lugar_id), responsableId: String(c.responsable_id), fondo: String(c.fondo).replace('.', ','), activa: c.activa });
    setModal({ id: c.id });
  };

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!modal || guardando) return;
    const fondo = leerMonto(form.fondo);
    if (!form.nombre.trim()) return toast.warning('Falta el nombre', 'Escribe el nombre de la caja');
    if (!form.lugarId) return toast.warning('Falta el lugar', 'Elige a qué lugar pertenece la caja');
    if (!form.responsableId) return toast.warning('Falta el responsable', 'Elige quién custodia la caja');
    if (Number.isNaN(fondo)) return toast.warning('Fondo no válido', 'Escribe el monto fijo de la caja (máximo 2 decimales)');
    const datos = { nombre: form.nombre.trim(), lugar_id: Number(form.lugarId), responsable_id: Number(form.responsableId), fondo };
    setGuardando(true);
    try {
      if (modal.id == null) {
        await cajaConfigService.crearCaja(datos);
        toast.success('Caja creada', 'Ahora designa a sus aprobadores');
      } else {
        await cajaConfigService.actualizarCaja(modal.id, { ...datos, activa: form.activa });
        toast.success('Caja actualizada');
      }
      setModal(null);
      await cargar();
    } catch (e: any) {
      toast.error('No se pudo guardar', e?.message);
    } finally {
      setGuardando(false);
    }
  };

  const guardarLimite = async () => {
    const valor = leerMonto(limite);
    if (Number.isNaN(valor)) return toast.warning('Monto no válido', 'Escribe un monto de hasta 2 decimales');
    setGuardandoLimite(true);
    try {
      const r = await cajaConfigService.fijarMontoAprobacion(valor);
      setLimite(String(r.valor).replace('.', ','));
      toast.success('Límite actualizado', `Desde ahora, los gastos mayores a ${bs(r.valor)} necesitan aprobación`);
    } catch (e: any) {
      toast.error('No se pudo guardar', e?.message);
    } finally {
      setGuardandoLimite(false);
    }
  };

  const agregarAprobador = async () => {
    if (aprobadoresDe == null || !nuevoAprobador) return;
    try {
      await cajaConfigService.agregarAprobador(aprobadoresDe, Number(nuevoAprobador));
      setNuevoAprobador('');
      await cargar();
    } catch (e: any) {
      toast.error('No se pudo agregar', e?.message);
    }
  };

  const alternarAprobador = async (id: number, activo: boolean) => {
    try {
      await cajaConfigService.fijarAprobador(id, activo);
      await cargar();
    } catch (e: any) {
      toast.error('No se pudo cambiar', e?.message);
    }
  };

  const cajaAprobadores = cajas.find((c) => c.id === aprobadoresDe);
  const yaDesignados = new Set((cajaAprobadores?.aprobadores || []).filter((a) => a.activo).map((a) => a.personal_id));

  const pag = usePaginada(cajas, 10, 'cajas chicas');

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscCreditCard}
        titulo="Cajas chicas"
        descripcion="Lugar, responsable y fondo de cada caja, y quiénes pueden aprobar sus compras"
        regresarA="/admin/caja-chica"
        meta={<>{cajas.length} caja{cajas.length === 1 ? '' : 's'}</>}
        acciones={
          <button type="button" onClick={abrirNueva} className="btn btn-md btn-primary">
            <VscAdd className="h-4 w-4" /> Nueva caja
          </button>
        }
      />

      {error && <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">{error}</div>}

      {/* Límite de aprobación (igual para todas las cajas) */}
      <div className="tarjeta flex flex-wrap items-end gap-4 p-5">
        <CampoFormulario etiqueta="Límite de aprobación (Bs)" ayuda="Un gasto MAYOR a este monto necesita que se anote quién lo aprobó. Vale para todas las cajas.">
          <input type="text" inputMode="decimal" value={limite} onChange={(e) => setLimite(e.target.value)} className="campo campo-sm w-40 font-bold" />
        </CampoFormulario>
        <button type="button" onClick={guardarLimite} disabled={guardandoLimite} className="btn btn-sm btn-soft mb-6">
          <VscCheck className="h-4 w-4" /> {guardandoLimite ? 'Guardando...' : 'Guardar límite'}
        </button>
      </div>

      <div className="tarjeta overflow-hidden">
        {cargando ? (
          <div className="h-56 animate-pulse bg-gray-light/60 dark:bg-white/5" aria-busy="true" />
        ) : cajas.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center gap-2 text-body-color">
            <VscCreditCard className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">Todavía no hay cajas chicas</p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-5 py-4">Caja</th>
                  <th className="px-5 py-4">Lugar</th>
                  <th className="px-5 py-4">Responsable</th>
                  <th className="px-5 py-4 text-right">Fondo</th>
                  <th className="px-5 py-4">Aprobadores</th>
                  <th className="px-5 py-4">Estado</th>
                  <th className="px-5 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {pag.visibles.map((c) => {
                  const activos = c.aprobadores.filter((a) => a.activo);
                  return (
                    <tr key={c.id} className="align-top transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30">
                      <td className="px-5 py-4 font-bold text-primary dark:text-white">{c.nombre}</td>
                      <td className="px-5 py-4 text-black dark:text-white">{c.lugar}</td>
                      <td className="px-5 py-4 text-black dark:text-white">{c.responsable}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-black dark:text-white">{bs(c.fondo)}</td>
                      <td className="px-5 py-4">
                        {activos.length === 0 ? (
                          <span className="font-semibold text-amber-600 dark:text-amber-400">Sin aprobadores</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {activos.map((a) => (
                              <span key={a.id} className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary dark:bg-white/10 dark:text-white">{a.nombre}</span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${c.activa ? 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white' : 'bg-gray-light text-body-color dark:bg-white/5'}`}>
                          {c.activa ? 'Activa' : 'Desactivada'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => { setNuevoAprobador(''); setAprobadoresDe(c.id); }} title="Aprobadores" aria-label={`Aprobadores de ${c.nombre}`} className="cursor-pointer rounded-lg p-1.5 text-primary transition-colors hover:bg-primary/10 dark:text-white">
                            <VscOrganization className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => abrirEditar(c)} title="Editar caja" aria-label={`Editar ${c.nombre}`} className="cursor-pointer rounded-lg p-1.5 text-amber-500 transition-colors hover:bg-amber-500/10">
                            <VscEdit className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {pag.pie}
          </>
        )}
      </div>

      {/* Crear / editar caja */}
      <ModalBase
        isOpen={!!modal}
        titulo={modal?.id == null ? 'Nueva caja chica' : 'Editar caja chica'}
        subtitulo="Cada responsable ve solo sus cajas"
        icono={VscCreditCard}
        onClose={() => setModal(null)}
        onSubmit={guardar}
        pie={
          <>
            <button type="button" onClick={() => setModal(null)} className="btn btn-md btn-secondary">Cancelar</button>
            <button type="submit" disabled={guardando} className="btn btn-md btn-primary">{guardando ? 'Guardando...' : 'Guardar'}</button>
          </>
        }
      >
        <CampoFormulario etiqueta="Nombre de la caja" requerido>
          <input type="text" value={form.nombre} maxLength={80} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Caja Oficina Central 1" className="campo" />
        </CampoFormulario>
        <CampoFormulario etiqueta="Lugar" requerido>
          <SearchableSelect placeholder="Elige el lugar" value={form.lugarId} options={opciones.lugares.map((l) => ({ id: l.id, label: l.nombre }))} onChange={(v) => setForm({ ...form, lugarId: v })} />
        </CampoFormulario>
        <CampoFormulario etiqueta="Responsable (custodia la caja)" requerido>
          <SearchableSelect placeholder="Elige a la persona" value={form.responsableId} options={opciones.personal.map((p) => ({ id: p.id, label: p.nombre, sublabel: p.cargo }))} onChange={(v) => setForm({ ...form, responsableId: v })} />
        </CampoFormulario>
        <CampoFormulario etiqueta="Fondo fijo (Bs)" requerido>
          <input type="text" inputMode="decimal" value={form.fondo} onChange={(e) => setForm({ ...form, fondo: e.target.value })} placeholder="0,00" className="campo max-w-[12rem] font-bold" />
        </CampoFormulario>
        {modal?.id != null && (
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
            <input type="checkbox" checked={form.activa} onChange={(e) => setForm({ ...form, activa: e.target.checked })} className="h-4 w-4 accent-[#06402B]" />
            Caja activa
          </label>
        )}
      </ModalBase>

      {/* Aprobadores de una caja */}
      <ModalBase
        isOpen={aprobadoresDe != null}
        titulo={`Aprobadores · ${cajaAprobadores?.nombre ?? ''}`}
        subtitulo="Quien registra un gasto grande elige, de esta lista, quién lo aprobó"
        icono={VscOrganization}
        onClose={() => setAprobadoresDe(null)}
        pie={<button type="button" onClick={() => setAprobadoresDe(null)} className="btn btn-md btn-secondary">Cerrar</button>}
      >
        {(cajaAprobadores?.aprobadores.length ?? 0) === 0 ? (
          <p className="text-body-color dark:text-body-color-dark">Esta caja todavía no tiene aprobadores.</p>
        ) : (
          <ul className="divide-y divide-stroke rounded-2xl border border-stroke dark:divide-stroke-dark dark:border-stroke-dark">
            {cajaAprobadores!.aprobadores.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className={a.activo ? '' : 'opacity-50'}>
                  <span className="block font-bold text-black dark:text-white">{a.nombre}</span>
                  <span className="block text-[11px] text-body-color dark:text-body-color-dark">{a.cargo}</span>
                </span>
                <button type="button" onClick={() => alternarAprobador(a.id, !a.activo)} className={`btn btn-sm ${a.activo ? 'btn-secondary' : 'btn-soft'}`}>
                  {a.activo ? 'Quitar' : 'Reactivar'}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <SearchableSelect
              placeholder="Agregar a una persona"
              value={nuevoAprobador}
              options={opciones.personal.filter((p) => !yaDesignados.has(p.id)).map((p) => ({ id: p.id, label: p.nombre, sublabel: p.cargo }))}
              onChange={setNuevoAprobador}
            />
          </div>
          <button type="button" onClick={agregarAprobador} disabled={!nuevoAprobador} className="btn btn-md btn-primary">
            <VscAdd className="h-4 w-4" /> Agregar
          </button>
        </div>
      </ModalBase>
    </div>
  );
};

export default CajasConfigPage;
