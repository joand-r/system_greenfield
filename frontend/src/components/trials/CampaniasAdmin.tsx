import React, { useState } from 'react';
import { VscCheck, VscEdit, VscLock, VscPlay } from 'react-icons/vsc';
import { useToast } from '../../contexts/ToastContext';
import { Campania, CampaniaForm, trialsService } from '../../services/trials/trials.service';

import { Boton, BotonNuevo } from '../ui/Boton';
import { mensajeError } from '../../utils/errores';

const VACIA: CampaniaForm = {
  nombre: '',
  ciclo: 'V',
  anio: new Date().getFullYear() % 100,
  fecha_inicio: '',
  fecha_fin: '',
};
const CICLO = { V: 'Verano', I: 'Invierno' } as const;

export const CampaniasAdmin: React.FC<{ campanias: Campania[]; onCambio: () => void }> = ({ campanias, onCambio }) => {
  const toast = useToast();
  const [form, setForm] = useState<(CampaniaForm & { id?: number }) | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const guardar = async () => {
    if (!form) return;
    const { id, ...datos } = form;
    const f: CampaniaForm = {
      ...datos,
      nombre: datos.nombre.trim(),
      anio: Number(datos.anio),
      fecha_inicio: datos.fecha_inicio || null,
      fecha_fin: datos.fecha_fin || null,
    };
    if (!f.nombre) return toast.error('Falta el nombre', 'Por ejemplo: Invierno 2025');
    setOcupado(true);
    try {
      if (id) await trialsService.actualizarCampania(id, f);
      else await trialsService.crearCampania(f);
      toast.success(id ? 'Campaña actualizada' : 'Campaña creada');
      setForm(null);
      onCambio();
    } catch (e) {
      toast.error('No se pudo guardar la campaña', mensajeError(e, 'Revisa los datos'));
    } finally {
      setOcupado(false);
    }
  };

  const cambiarEstado = async (c: Campania, accion: 'activar' | 'cerrar') => {
    if (accion === 'activar' && !window.confirm(`¿Activar "${c.nombre}"? La campaña activa actual se cerrará.`)) return;
    if (accion === 'cerrar' && !window.confirm(`¿Cerrar "${c.nombre}"? Quedará solo de consulta.`)) return;
    try {
      if (accion === 'activar') await trialsService.activarCampania(c.id);
      else await trialsService.cerrarCampania(c.id);
      toast.success(accion === 'activar' ? 'Campaña activada' : 'Campaña cerrada');
      onCambio();
    } catch (e) {
      toast.error('No se pudo cambiar el estado', mensajeError(e, 'Inténtalo de nuevo'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-body-color dark:text-body-color-dark">
          La campaña se elige como filtro en todo Trials. Solo una está activa a la vez.
        </p>
        <BotonNuevo onClick={() => setForm({ ...VACIA })}>Nueva campaña</BotonNuevo>
      </div>

      {form && (
        <section className="tarjeta space-y-3 p-5">
          <h3 className="font-titulo text-sm font-bold text-black dark:text-white">
            {form.id ? 'Editar campaña' : 'Nueva campaña'}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block lg:col-span-2">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
                Nombre
              </span>
              <input
                className="campo"
                maxLength={100}
                placeholder="Invierno 2026"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
                Ciclo
              </span>
              <select
                className="campo"
                value={form.ciclo}
                onChange={(e) => setForm({ ...form, ciclo: e.target.value as 'V' | 'I' })}
              >
                <option value="V">Verano (V)</option>
                <option value="I">Invierno (I)</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
                Año (2 dígitos)
              </span>
              <input
                type="number"
                min={0}
                max={99}
                className="campo"
                value={form.anio}
                onChange={(e) => setForm({ ...form, anio: Number(e.target.value) })}
              />
            </label>
            <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-1">
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
                  Inicio
                </span>
                <input
                  type="date"
                  className="campo"
                  value={form.fecha_inicio || ''}
                  onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
                  Fin
                </span>
                <input
                  type="date"
                  className="campo"
                  value={form.fecha_fin || ''}
                  onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })}
                />
              </label>
            </div>
          </div>
          <div className="flex gap-2">
            <Boton type="button" cargando={ocupado} onClick={guardar}>
              <VscCheck /> Guardar
            </Boton>
            <Boton type="button" variante="secondary" onClick={() => setForm(null)}>
              Cancelar
            </Boton>
          </div>
        </section>
      )}

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {campanias.map((c) => (
          <li key={c.id} className="tarjeta flex flex-col gap-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-titulo text-base font-bold text-black dark:text-white">{c.nombre}</p>
                <p className="text-xs text-body-color dark:text-body-color-dark">
                  {CICLO[c.ciclo]} · año {String(c.anio).padStart(2, '0')}
                  {c.fecha_inicio ? ` · ${c.fecha_inicio}${c.fecha_fin ? ` → ${c.fecha_fin}` : ''}` : ''}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${c.estado === 'ACTIVA' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200' : 'bg-black/10 text-black/70 dark:bg-white/15 dark:text-white/80'}`}
              >
                {c.estado === 'ACTIVA' ? 'Activa' : 'Cerrada'}
              </span>
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              <Boton
                type="button"
                variante="secondary"
                tamano="sm"
                onClick={() =>
                  setForm({
                    id: c.id,
                    nombre: c.nombre,
                    ciclo: c.ciclo,
                    anio: c.anio,
                    fecha_inicio: c.fecha_inicio || '',
                    fecha_fin: c.fecha_fin || '',
                  })
                }
              >
                <VscEdit /> Editar
              </Boton>
              {c.estado === 'ACTIVA' ? (
                <Boton
                  type="button"
                  variante="soft"
                  tamano="sm"
                  icono={VscLock}
                  onClick={() => cambiarEstado(c, 'cerrar')}
                >
                  Cerrar campaña
                </Boton>
              ) : (
                <Boton type="button" variante="soft" tamano="sm" onClick={() => cambiarEstado(c, 'activar')}>
                  <VscPlay /> Activar
                </Boton>
              )}
            </div>
          </li>
        ))}
        {campanias.length === 0 && (
          <li className="tarjeta p-6 text-center text-sm text-body-color dark:text-body-color-dark sm:col-span-2 lg:col-span-3">
            Aún no hay campañas. Crea la primera para poder registrar ensayos.
          </li>
        )}
      </ul>
    </div>
  );
};
