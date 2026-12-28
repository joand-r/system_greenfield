import React, { useEffect, useState } from 'react';
import { VscLock, VscSymbolField } from 'react-icons/vsc';
import { PaginaProp, PieModal } from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Insignia } from '../../components/ui/Insignia';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { fechaCorta } from '../../components/propiedades/dominio/format';
import { hoyISO } from '../../utils/fecha';
import type { Campana } from '../../components/propiedades/types';

import { Boton, BotonNuevo } from '../../components/ui/Boton';

const TIPOS: Record<Campana['tipo'], string> = { verano: 'Verano', invierno: 'Invierno', otra: 'Otra' };

export const CampanasPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [form, setForm] = useState<{ nombre: string; tipo: Campana['tipo']; inicio: string; fin: string } | null>(null);
  useEffect(() => {
    document.title = 'Campañas | Propiedades';
  }, []);

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    if (!form.nombre.trim()) return toast.warning('Falta el nombre', 'Escribe el nombre de la campaña');
    if (!form.inicio) return toast.warning('Falta el inicio', 'Elige la fecha de inicio');
    if (form.fin && form.fin < form.inicio)
      return toast.warning('Fechas incorrectas', 'El fin no puede ser antes del inicio');
    const r = await p.a.guardarCampana({
      nombre: form.nombre.trim(),
      tipo: form.tipo,
      inicio: form.inicio,
      fin: form.fin || null,
    });
    if (!r.ok) return toast.error('No se pudo guardar', r.error);
    toast.success('Campaña creada', form.nombre.trim());
    setForm(null);
  };

  const cerrar = async (c: Campana) => {
    const r = await p.a.cerrarCampana(c.id);
    if (!r.ok) return toast.error('No se pudo cerrar', r.error);
    toast.success('Campaña cerrada', c.nombre);
  };

  const columnas: Columna<Campana>[] = [
    { titulo: 'Campaña', render: (c) => <span className="font-bold text-primary dark:text-white">{c.nombre}</span> },
    { titulo: 'Tipo', render: (c) => TIPOS[c.tipo] },
    { titulo: 'Inicio', render: (c) => fechaCorta(c.inicio) },
    { titulo: 'Fin', render: (c) => (c.fin ? fechaCorta(c.fin) : '—') },
    {
      titulo: 'Estado',
      render: (c) => (
        <Insignia tono={c.estado === 'abierta' ? 'ok' : 'neutro'}>
          {c.estado === 'abierta' ? 'Abierta' : 'Cerrada'}
        </Insignia>
      ),
    },
    {
      titulo: '',
      derecha: true,
      render: (c) =>
        p.puede.config && c.estado === 'abierta' ? (
          <Boton
            type="button"
            variante="soft"
            tamano="sm"
            icono={VscLock}
            onClick={(ev) => {
              ev.stopPropagation();
              void cerrar(c);
            }}
          >
            Cerrar campaña
          </Boton>
        ) : null,
    },
  ];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Campañas"
      descripcion="Son las mismas para todas las propiedades. En cada lote se elige qué cultivo lleva en la campaña abierta."
      icono={VscSymbolField}
      meta={`${p.e.campanas.length} campaña${p.e.campanas.length === 1 ? '' : 's'}`}
      acciones={
        p.puede.config && (
          <BotonNuevo onClick={() => setForm({ nombre: '', tipo: 'verano', inicio: hoyISO(), fin: '' })}>
            Nueva campaña
          </BotonNuevo>
        )
      }
    >
      <TablaDatos
        filas={[...p.e.campanas].sort((a, b) => b.inicio.localeCompare(a.inicio))}
        columnas={columnas}
        clave={(c) => c.id}
        busqueda={(c) => `${c.nombre} ${TIPOS[c.tipo]}`}
        placeholder="Buscar campaña…"
        nombre="campañas"
        vacio='Todavía no hay campañas. Crea la primera con "Nueva campaña".'
      />

      {form && (
        <ModalBase
          isOpen
          titulo="Nueva campaña"
          icono={VscSymbolField}
          onClose={() => setForm(null)}
          onSubmit={guardar}
          pie={<PieModal onCancelar={() => setForm(null)} />}
        >
          <CampoFormulario etiqueta="Nombre" requerido>
            <input
              type="text"
              value={form.nombre}
              maxLength={80}
              autoFocus
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="campo"
              placeholder="Ej: Verano 2027/28"
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Tipo">
            <SegmentedSwitch<Campana['tipo']>
              value={form.tipo}
              onChange={(v) => setForm({ ...form, tipo: v })}
              options={[
                { value: 'verano', label: 'Verano' },
                { value: 'invierno', label: 'Invierno' },
                { value: 'otra', label: 'Otra' },
              ]}
            />
          </CampoFormulario>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Inicio" requerido>
              <input
                type="date"
                value={form.inicio}
                onChange={(e) => setForm({ ...form, inicio: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Fin" ayuda="Opcional: se llena al cerrarla.">
              <input
                type="date"
                value={form.fin}
                min={form.inicio}
                onChange={(e) => setForm({ ...form, fin: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
          </div>
        </ModalBase>
      )}
    </PaginaProp>
  );
};
