import React, { useEffect, useState } from 'react';
import { VscDatabase, VscTools, VscArchive } from 'react-icons/vsc';
import { PaginaProp, Selector, PieModal, Vacio } from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { esCombustible, esTanque } from '../../services/propiedades/store';
import { bs, cant } from '../../components/propiedades/dominio/format';
import { IconoTanque, colorPorNivel } from '../../components/propiedades/equipos/TarjetaTanque';
import type { Deposito } from '../../components/propiedades/types';

import { BotonNuevo } from '../../components/ui/Boton';
import { BotonEditar } from '../../components/ui/TablaDatos';

interface Form {
  id?: number;
  propiedadId: string;
  nombre: string;
  tipoId: string;
  responsableId: string;
  capacidadL: string;
  activo: boolean;
}

export const DepositosPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [form, setForm] = useState<Form | null>(null);
  useEffect(() => {
    document.title = 'Depósitos | Propiedades';
  }, []);

  const nuevo = () =>
    setForm({
      propiedadId: p.propiedadPorDefecto,
      nombre: '',
      tipoId: '',
      responsableId: '',
      capacidadL: '',
      activo: true,
    });
  const editar = (d: Deposito) =>
    setForm({
      id: d.id,
      propiedadId: String(d.propiedadId),
      nombre: d.nombre,
      tipoId: String(d.tipoId),
      responsableId: d.responsableId ? String(d.responsableId) : '',
      capacidadL: d.capacidadL ? String(d.capacidadL) : '',
      activo: d.activo,
    });
  const set = (parche: Partial<Form>) => setForm((f) => (f ? { ...f, ...parche } : f));

  const tanqueForm = form ? p.lista(Number(form.tipoId)) === 'Tanque de combustible' : false;
  const personal = form
    ? p.e.personal.filter((x) =>
        p.e.propiedades.find((q) => q.id === Number(form.propiedadId))?.personalIds.includes(x.id),
      )
    : [];

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    if (!form.propiedadId || !form.tipoId)
      return toast.warning('Faltan datos', 'Elige la propiedad y el tipo de depósito');
    if (tanqueForm && !(Number(form.capacidadL) > 0))
      return toast.warning('Falta la capacidad', 'Indica los litros que caben en el tanque');
    const r = await p.a.guardarDeposito({
      id: form.id,
      propiedadId: Number(form.propiedadId),
      nombre: form.nombre,
      tipoId: Number(form.tipoId),
      responsableId: form.responsableId ? Number(form.responsableId) : null,
      capacidadL: tanqueForm ? Number(form.capacidadL) : null,
      activo: form.activo,
    });
    if (!r.ok) return toast.error('No se pudo guardar', r.error);
    toast.success(form.id ? 'Depósito actualizado' : 'Depósito creado');
    setForm(null);
  };

  const lista = p.depositosAlcance;

  return (
    <PaginaProp
      titulo="Depósitos"
      descripcion="Dónde se guarda cada cosa: almacenes, talleres y tanques de combustible."
      icono={VscDatabase}
      meta={`${lista.length} depósito${lista.length === 1 ? '' : 's'}`}
      acciones={p.puede.registrar && <BotonNuevo onClick={nuevo}>Nuevo depósito</BotonNuevo>}
    >
      {lista.length === 0 ? (
        <div className="tarjeta">
          <Vacio icono={VscDatabase} titulo="Todavía no hay depósitos" texto='Crea el primero con "Nuevo depósito".' />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((d) => {
            const tanque = esTanque(p.e, d);
            const tipo = p.lista(d.tipoId);
            const litros = tanque
              ? p.e.items.filter((i) => esCombustible(p.e, i)).reduce((t, i) => t + p.stockDe(d.id, i.id), 0)
              : 0;
            const nivel = tanque && d.capacidadL ? Math.max(0, Math.min(1, litros / d.capacidadL)) : null;
            const conStock = p.e.items.filter((i) => p.stockDe(d.id, i.id) > 0);
            const valor = conStock.reduce((t, i) => t + p.stockDe(d.id, i.id) * p.costo(i.id), 0);
            const color = colorPorNivel(nivel);
            const Icono = /taller/i.test(tipo) ? VscTools : VscArchive;
            return (
              <div
                key={d.id}
                className={`tarjeta flex flex-col gap-3 p-4 transition-shadow hover:shadow-lg ${d.activo ? '' : 'opacity-60'}`}
              >
                <div className="flex items-center gap-3">
                  {tanque ? (
                    <IconoTanque nivel={nivel ?? (litros > 0 ? 0.5 : 0)} color={color} className="h-12 w-10 shrink-0" />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                      <Icono className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-titulo text-base font-bold leading-tight text-black dark:text-white">
                      {d.nombre}{' '}
                      {!d.activo && <span className="text-[11px] font-normal text-body-color">(desactivado)</span>}
                    </p>
                    <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
                      {tipo} · {p.propiedad(d.propiedadId)}
                    </p>
                  </div>
                  {p.puede.registrar && <BotonEditar titulo={`Editar ${d.nombre}`} onClick={() => editar(d)} />}
                </div>

                {tanque ? (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="font-titulo text-2xl font-bold text-black dark:text-white">
                        {cant(litros)} L
                      </span>
                      <span className="text-xs text-body-color dark:text-body-color-dark">
                        {d.capacidadL
                          ? `${Math.round((nivel ?? 0) * 100)} % de ${cant(d.capacidadL)} L`
                          : 'sin capacidad'}
                      </span>
                    </div>
                    {nivel !== null && (
                      <div
                        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-light dark:bg-white/10"
                        role="img"
                        aria-label={`Nivel del tanque ${Math.round(nivel * 100)}%`}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${nivel * 100}%`, background: color }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-baseline justify-between">
                    <span className="font-titulo text-2xl font-bold text-black dark:text-white">
                      {conStock.length}{' '}
                      <span className="text-xs font-normal text-body-color dark:text-body-color-dark">
                        ítem{conStock.length === 1 ? '' : 's'} con stock
                      </span>
                    </span>
                    {p.puede.costos && (
                      <span className="text-sm font-bold text-primary dark:text-green-400">{bs(valor)}</span>
                    )}
                  </div>
                )}

                <p className="mt-auto truncate text-[11px] text-body-color dark:text-body-color-dark">
                  Responsable: <b className="text-black dark:text-white">{p.persona(d.responsableId)}</b>
                </p>
              </div>
            );
          })}
        </div>
      )}

      {form && (
        <ModalBase
          isOpen
          titulo={form.id ? 'Editar depósito' : 'Nuevo depósito'}
          icono={VscDatabase}
          onClose={() => setForm(null)}
          onSubmit={guardar}
          pie={<PieModal onCancelar={() => setForm(null)} />}
        >
          <CampoFormulario etiqueta="Propiedad" requerido>
            <Selector
              value={form.propiedadId}
              onChange={(v) => set({ propiedadId: v, responsableId: '' })}
              disabled={form.id != null}
              opciones={p.visibles.map((q) => ({ id: q.id, label: q.nombre }))}
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Nombre" requerido>
            <input
              type="text"
              value={form.nombre}
              maxLength={80}
              onChange={(e) => set({ nombre: e.target.value })}
              className="campo"
              placeholder="Ej: Almacén central"
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Tipo" requerido>
            <Selector
              value={form.tipoId}
              onChange={(v) => set({ tipoId: v })}
              opciones={p.valores('tipo_deposito').map((l) => ({ id: l.id, label: l.nombre }))}
            />
          </CampoFormulario>
          {tanqueForm && (
            <CampoFormulario etiqueta="Capacidad (litros)" requerido>
              <input
                type="number"
                min="0"
                step="any"
                value={form.capacidadL}
                onChange={(e) => set({ capacidadL: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
          )}
          <CampoFormulario etiqueta="Responsable" ayuda="Solo el personal designado en la propiedad.">
            <Selector
              value={form.responsableId}
              onChange={(v) => set({ responsableId: v })}
              placeholder="Sin responsable"
              opciones={personal.map((x) => ({ id: x.id, label: x.nombre }))}
            />
          </CampoFormulario>
          {form.id != null && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => set({ activo: e.target.checked })}
                className="h-4 w-4 accent-[#06402B]"
              />
              Depósito activo
            </label>
          )}
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default DepositosPage;
