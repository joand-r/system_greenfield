import React, { useEffect, useMemo, useState } from 'react';
import { VscArrowSwap } from 'react-icons/vsc';
import {
  PaginaProp,
  Selector,
  PieModal,
  EditorLineas,
  CampoNota,
  lineasValidas,
  type LineaForm,
  FiltroDeposito,
} from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { cant, fechaCorta } from '../../components/propiedades/dominio/format';
import { hoyISO } from '../../utils/fecha';
import type { Traspaso } from '../../components/propiedades/types';

import { BotonNuevo } from '../../components/ui/Boton';

interface Form {
  origenId: string;
  destinoId: string;
  fecha: string;
  nota: string;
  lineas: LineaForm[];
}

export const TraspasosPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [depF, setDepF] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  useEffect(() => {
    document.title = 'Traspasos | Propiedades';
  }, []);

  const filas = useMemo(
    () =>
      p.e.traspasos
        .filter(
          (t) =>
            p.enVisibles(p.e.depositos.find((d) => d.id === t.origenId)?.propiedadId) ||
            p.enVisibles(p.e.depositos.find((d) => d.id === t.destinoId)?.propiedadId),
        )
        .filter((t) => !depF || t.origenId === Number(depF) || t.destinoId === Number(depF))
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    [p.e.traspasos, p.e.depositos, p.visibles, depF],
  );
  const set = (parche: Partial<Form>) => setForm((f) => (f ? { ...f, ...parche } : f));
  const dep = (id: number) => p.e.depositos.find((d) => d.id === id)?.nombre ?? '—';
  const items = p.e.items
    .filter((i) => i.activo)
    .map((i) => ({
      id: i.id,
      nombre: i.nombre,
      unidad: p.lista(i.unidadId).toLowerCase(),
      sublabel: p.lista(i.categoriaId),
    }));

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    if (!form.origenId || !form.destinoId) return toast.warning('Faltan depósitos', 'Elige el origen y el destino');
    const lineas = lineasValidas(form.lineas).map((l) => ({ itemId: l.itemId, cantidad: l.cantidad }));
    if (!lineas.length) return toast.warning('Faltan ítems', 'Agrega al menos un ítem con su cantidad');
    const r = await p.a.registrarTraspaso({
      origenId: Number(form.origenId),
      destinoId: Number(form.destinoId),
      fecha: form.fecha,
      nota: form.nota.trim(),
      items: lineas,
    });
    if (!r.ok) return toast.error('No se pudo registrar', r.error);
    toast.success('Traspaso registrado');
    setForm(null);
  };

  const columnas: Columna<Traspaso>[] = [
    { titulo: 'Traspaso', render: (t) => <span className="font-bold text-primary dark:text-white">{t.numero}</span> },
    { titulo: 'Fecha', render: (t) => fechaCorta(t.fecha) },
    { titulo: 'Movimiento', render: (t) => `${dep(t.origenId)} → ${dep(t.destinoId)}` },
    {
      titulo: 'Ítems',
      render: (t) =>
        t.items
          .map((l) => {
            const it = p.e.items.find((i) => i.id === l.itemId);
            return `${it?.nombre} (${cant(l.cantidad)})`;
          })
          .join(', '),
    },
    { titulo: 'Nota', render: (t) => t.nota || '—' },
  ];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Traspasos"
      descripcion="Mover mercadería entre depósitos: baja en el origen y sube en el destino."
      icono={VscArrowSwap}
      meta={`${filas.length} traspaso${filas.length === 1 ? '' : 's'}`}
      acciones={
        p.puede.registrar && (
          <BotonNuevo
            onClick={() =>
              setForm({
                origenId: '',
                destinoId: '',
                fecha: hoyISO(),
                nota: '',
                lineas: [{ itemId: '', cantidad: '' }],
              })
            }
          >
            Nuevo traspaso
          </BotonNuevo>
        )
      }
    >
      <TablaDatos
        barra={<FiltroDeposito value={depF} onChange={setDepF} />}
        filas={filas}
        columnas={columnas}
        clave={(t) => t.id}
        busqueda={(t) => `${t.numero} ${dep(t.origenId)} ${dep(t.destinoId)} ${t.nota}`}
        placeholder="Buscar traspaso..."
        nombre="traspasos"
        vacio="Todavía no hay traspasos."
      />

      {form && (
        <ModalBase
          isOpen
          titulo="Nuevo traspaso"
          icono={VscArrowSwap}
          ancho="lg"
          onClose={() => setForm(null)}
          onSubmit={guardar}
          pie={<PieModal onCancelar={() => setForm(null)} texto="Registrar traspaso" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Sale de" requerido>
              <Selector
                value={form.origenId}
                onChange={(v) => set({ origenId: v, lineas: [] })}
                opciones={p.depositosVisibles
                  .filter((d) => d.activo)
                  .map((d) => ({ id: d.id, label: `${d.nombre} (${p.propiedad(d.propiedadId)})` }))}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Llega a" requerido>
              <Selector
                value={form.destinoId}
                onChange={(v) => set({ destinoId: v })}
                opciones={p.depositosVisibles
                  .filter((d) => d.activo && String(d.id) !== form.origenId)
                  .map((d) => ({ id: d.id, label: `${d.nombre} (${p.propiedad(d.propiedadId)})` }))}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Fecha" requerido>
              <input
                type="date"
                value={form.fecha}
                max={hoyISO()}
                onChange={(e) => set({ fecha: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
          </div>
          <CampoNota
            value={form.nota}
            onChange={(v) => set({ nota: v })}
            placeholder="Por qué se traslada, quién lo lleva..."
          />
          <EditorLineas
            lineas={form.lineas}
            onChange={(l) => set({ lineas: l })}
            items={items}
            soloConStock
            textoSinDeposito="Elige primero de dónde sale."
            disponible={form.origenId ? (id) => p.stockDe(Number(form.origenId), id) : undefined}
          />
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default TraspasosPage;
