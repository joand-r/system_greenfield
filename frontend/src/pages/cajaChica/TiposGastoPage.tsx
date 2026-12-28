import React, { useCallback, useEffect, useState } from 'react';
import { VscChecklist } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { useToast } from '../../contexts/ToastContext';
import { cajaConfigService } from '../../services/cajaChica/cajaChica.service';
import type { TipoGasto } from '../../components/cajaChica/types';
import { TablaDatos, EstadoPill, BotonEditar } from '../../components/ui/TablaDatos';

import { Boton, BotonNuevo } from '../../components/ui/Boton';
import { comoErrorApp } from '../../utils/errores';

interface FormTipo {
  nombre: string;
  pideOrigenDestino: boolean;
  activo: boolean;
  orden: string;
}

const formVacio: FormTipo = { nombre: '', pideOrigenDestino: false, activo: true, orden: '0' };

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
    } catch (causa) {
      const e = comoErrorApp(causa);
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
    const datos = {
      nombre: form.nombre.trim(),
      pide_origen_destino: form.pideOrigenDestino,
      orden: Number.isNaN(orden) ? 0 : orden,
    };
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
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo guardar', e?.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscChecklist}
        titulo="Tipos de gasto"
        descripcion="Lo que se elige al registrar un gasto de caja chica"
        regresarA="/admin/gestion"
        meta={
          <>
            {tipos.length} tipo{tipos.length === 1 ? '' : 's'}
          </>
        }
        acciones={<BotonNuevo onClick={abrirNuevo}>Nuevo tipo</BotonNuevo>}
      />

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <TablaDatos
        filas={tipos}
        cargando={cargando}
        clave={(t) => t.id}
        nombre="tipos de gasto"
        iconoVacio={VscChecklist}
        vacio="Aún no hay tipos de gasto"
        colorFila={(t) => (t.activo ? 'ok' : 'neutro')}
        columnas={[
          {
            titulo: 'Tipo de gasto',
            render: (t) => <span className="font-bold text-primary dark:text-white">{t.nombre}</span>,
          },
          { titulo: 'Pide origen y destino', render: (t) => (t.pide_origen_destino ? 'Sí' : 'No') },
          {
            titulo: 'Estado',
            render: (t) => (
              <EstadoPill tono={t.activo ? 'ok' : 'neutro'}>{t.activo ? 'Activo' : 'Desactivado'}</EstadoPill>
            ),
          },
        ]}
        acciones={(t) => <BotonEditar titulo={`Editar ${t.nombre}`} onClick={() => abrirEditar(t)} />}
      />

      <ModalBase
        isOpen={!!modal}
        titulo={modal?.id == null ? 'Nuevo tipo de gasto' : 'Editar tipo de gasto'}
        subtitulo="Los tipos desactivados dejan de ofrecerse, pero los gastos ya registrados se conservan"
        icono={VscChecklist}
        onClose={() => setModal(null)}
        onSubmit={guardar}
        pie={
          <>
            <Boton type="button" onClick={() => setModal(null)} variante="secondary">
              Cancelar
            </Boton>
            <Boton type="submit" cargando={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </Boton>
          </>
        }
      >
        <CampoFormulario etiqueta="Nombre" requerido>
          <input
            type="text"
            value={form.nombre}
            maxLength={80}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            placeholder="Ej: Transporte local"
            className="campo"
          />
        </CampoFormulario>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
          <input
            type="checkbox"
            checked={form.pideOrigenDestino}
            onChange={(e) => setForm({ ...form, pideOrigenDestino: e.target.checked })}
            className="h-4 w-4 accent-[#06402B]"
          />
          Pide origen y destino al registrar el gasto
        </label>
        <CampoFormulario etiqueta="Orden en la lista">
          <input
            type="number"
            value={form.orden}
            onChange={(e) => setForm({ ...form, orden: e.target.value })}
            className="campo max-w-[8rem]"
          />
        </CampoFormulario>
        {modal?.id != null && (
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
            <input
              type="checkbox"
              checked={form.activo}
              onChange={(e) => setForm({ ...form, activo: e.target.checked })}
              className="h-4 w-4 accent-[#06402B]"
            />
            Tipo activo
          </label>
        )}
      </ModalBase>
    </div>
  );
};

export default TiposGastoPage;
