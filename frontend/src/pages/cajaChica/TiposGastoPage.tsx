import React, { useCallback, useEffect, useState } from 'react';
import { VscAdd, VscChecklist, VscEdit } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { useToast } from '../../contexts/ToastContext';
import { cajaConfigService } from '../../services/cajaChica.service';
import type { TipoGasto } from '../../components/cajaChica/types';
import { usePaginada } from '../../hooks/usePaginada';

interface FormTipo {
  nombre: string;
  pideOrigenDestino: boolean;
  activo: boolean;
  orden: string;
}

const formVacio: FormTipo = { nombre: '', pideOrigenDestino: false, activo: true, orden: '0' };

/** Gestión → Tipos de gasto: el catálogo que se elige al registrar un gasto de caja chica */
export const TiposGastoPage: React.FC = () => {
  const toast = useToast();
  const [tipos, setTipos] = useState<TipoGasto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState<{ id: number | null } | null>(null);
  const [form, setForm] = useState<FormTipo>(formVacio);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setTipos(await cajaConfigService.tiposGasto());
      setError('');
    } catch (e: any) {
      setError(e?.message || 'No se pudieron cargar los tipos de gasto');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Tipos de gasto | Gestión';
    cargar();
  }, [cargar]);

  const abrirNuevo = () => {
    setForm({ ...formVacio, orden: String((tipos.reduce((m, t) => Math.max(m, t.orden), 0) || 0) + 1) });
    setModal({ id: null });
  };

  const abrirEditar = (t: TipoGasto) => {
    setForm({ nombre: t.nombre, pideOrigenDestino: t.pide_origen_destino, activo: t.activo, orden: String(t.orden) });
    setModal({ id: t.id });
  };

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!modal || guardando) return;
    if (!form.nombre.trim()) return toast.warning('Falta el nombre', 'Escribe el nombre del tipo de gasto');
    const orden = Number.parseInt(form.orden, 10);
    const datos = { nombre: form.nombre.trim(), pide_origen_destino: form.pideOrigenDestino, orden: Number.isNaN(orden) ? 0 : orden };
    setGuardando(true);
    try {
      if (modal.id == null) {
        await cajaConfigService.crearTipoGasto(datos);
        toast.success('Tipo de gasto creado');
      } else {
        await cajaConfigService.actualizarTipoGasto(modal.id, { ...datos, activo: form.activo });
        toast.success('Tipo de gasto actualizado');
      }
      setModal(null);
      await cargar();
    } catch (e: any) {
      toast.error('No se pudo guardar', e?.message);
    } finally {
      setGuardando(false);
    }
  };

  const pag = usePaginada(tipos, 10, 'tipos de gasto');

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscChecklist}
        titulo="Tipos de gasto"
        descripcion="Lo que se elige al registrar un gasto de caja chica"
        regresarA="/admin/gestion"
        meta={<>{tipos.length} tipo{tipos.length === 1 ? '' : 's'}</>}
        acciones={
          <button type="button" onClick={abrirNuevo} className="btn btn-md btn-primary">
            <VscAdd className="h-4 w-4" /> Nuevo tipo
          </button>
        }
      />

      {error && <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">{error}</div>}

      <div className="tarjeta overflow-hidden">
        {cargando ? (
          <div className="h-48 animate-pulse bg-gray-light/60 dark:bg-white/5" aria-busy="true" />
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-6 py-4">Tipo de gasto</th>
                  <th className="px-6 py-4">Pide origen y destino</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {pag.visibles.map((t) => (
                  <tr key={t.id} className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30">
                    <td className="px-6 py-4 font-bold text-primary dark:text-white">{t.nombre}</td>
                    <td className="px-6 py-4 text-black dark:text-white">{t.pide_origen_destino ? 'Sí' : 'No'}</td>
                    <td className="px-6 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${t.activo ? 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white' : 'bg-gray-light text-body-color dark:bg-white/5'}`}>
                        {t.activo ? 'Activo' : 'Desactivado'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button type="button" onClick={() => abrirEditar(t)} title="Editar" aria-label={`Editar ${t.nombre}`} className="cursor-pointer rounded-lg p-1.5 text-amber-500 transition-colors hover:bg-amber-500/10">
                        <VscEdit className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pag.pie}
          </>
        )}
      </div>

      <ModalBase
        isOpen={!!modal}
        titulo={modal?.id == null ? 'Nuevo tipo de gasto' : 'Editar tipo de gasto'}
        subtitulo="Los tipos desactivados dejan de ofrecerse, pero los gastos ya registrados se conservan"
        icono={VscChecklist}
        onClose={() => setModal(null)}
        onSubmit={guardar}
        pie={
          <>
            <button type="button" onClick={() => setModal(null)} className="btn btn-md btn-secondary">Cancelar</button>
            <button type="submit" disabled={guardando} className="btn btn-md btn-primary">{guardando ? 'Guardando...' : 'Guardar'}</button>
          </>
        }
      >
        <CampoFormulario etiqueta="Nombre" requerido>
          <input type="text" value={form.nombre} maxLength={80} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Transporte local" className="campo" />
        </CampoFormulario>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
          <input type="checkbox" checked={form.pideOrigenDestino} onChange={(e) => setForm({ ...form, pideOrigenDestino: e.target.checked })} className="h-4 w-4 accent-[#06402B]" />
          Pide origen y destino al registrar el gasto
        </label>
        <CampoFormulario etiqueta="Orden en la lista">
          <input type="number" value={form.orden} onChange={(e) => setForm({ ...form, orden: e.target.value })} className="campo max-w-[8rem]" />
        </CampoFormulario>
        {modal?.id != null && (
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
            <input type="checkbox" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} className="h-4 w-4 accent-[#06402B]" />
            Tipo activo
          </label>
        )}
      </ModalBase>
    </div>
  );
};

export default TiposGastoPage;
