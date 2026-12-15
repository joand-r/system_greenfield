import React, { useEffect, useMemo, useState } from 'react';
import { VscAdd, VscArrowDown } from 'react-icons/vsc';
import { PaginaProp, Selector, PieModal, EditorLineas, lineasValidas, Dato, type LineaForm, FiltroDeposito } from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Insignia } from '../../components/ui/Insignia';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { bs, cant, fechaCorta } from '../../components/propiedades/format';
import { hoyISO } from '../../utils/fecha';
import type { Entrada } from '../../components/propiedades/types';

interface Form {
  depositoId: string;
  proveedorId: string;
  fecha: string;
  nroDocumento: string;
  condicion: 'contado' | 'credito';
  vence: string;
  lineas: LineaForm[];
}

const total = (e: Entrada) => e.items.reduce((s, l) => s + l.cantidad * l.costoUnit, 0);

/** Entradas: compras o ingresos de mercadería a un depósito */
export const EntradasPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [form, setForm] = useState<Form | null>(null);
  const [depF, setDepF] = useState('');
  const [detalle, setDetalle] = useState<number | null>(null);
  useEffect(() => {
    document.title = 'Entradas | Propiedades';
  }, []);

  const filas = useMemo(() => p.e.entradas.filter((x) => p.enVisibles(p.e.depositos.find((d) => d.id === x.depositoId)?.propiedadId)).filter((x) => !depF || x.depositoId === Number(depF)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id), [p.e.entradas, p.e.depositos, p.visibles, depF]);
  const items = p.e.items.filter((i) => i.activo).map((i) => ({ id: i.id, nombre: i.nombre, unidad: p.lista(i.unidadId).toLowerCase(), sublabel: p.lista(i.categoriaId) }));
  const set = (parche: Partial<Form>) => setForm((f) => (f ? { ...f, ...parche } : f));
  const det = detalle != null ? p.e.entradas.find((x) => x.id === detalle) : null;

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    if (!form.depositoId) return toast.warning('Falta el depósito', 'Elige a qué depósito entra la mercadería');
    const lineas = lineasValidas(form.lineas);
    if (!lineas.length) return toast.warning('Faltan ítems', 'Agrega al menos un ítem con su cantidad');
    if (form.condicion === 'credito' && !form.vence) return toast.warning('Falta el vencimiento', 'Indica hasta cuándo se debe pagar');
    const r = await p.a.registrarEntrada({
      depositoId: Number(form.depositoId),
      proveedorId: form.proveedorId ? Number(form.proveedorId) : null,
      fecha: form.fecha,
      nroDocumento: form.nroDocumento.trim(),
      condicion: form.condicion,
      pagada: form.condicion === 'contado',
      vence: form.condicion === 'credito' ? form.vence : null,
      items: lineas,
    });
    if (!r.ok) return toast.error('No se pudo registrar', r.error);
    toast.success('Entrada registrada', 'El stock del depósito ya se actualizó');
    setForm(null);
  };

  const columnas: Columna<Entrada>[] = [
    { titulo: 'Entrada', render: (x) => <div><p className="font-bold text-primary dark:text-white">{x.numero}</p><p className="text-[11px] text-body-color dark:text-body-color-dark">{x.nroDocumento || 'Sin documento'} · {x.items.length} ítem{x.items.length === 1 ? '' : 's'}</p></div> },
    { titulo: 'Fecha', render: (x) => fechaCorta(x.fecha) },
    { titulo: 'Depósito', render: (x) => p.e.depositos.find((d) => d.id === x.depositoId)?.nombre ?? '—' },
    { titulo: 'Proveedor', render: (x) => p.e.proveedores.find((v) => v.id === x.proveedorId)?.nombre ?? '—' },
    { titulo: 'Pago', render: (x) => (x.condicion === 'contado' ? <Insignia tono="ok">Contado</Insignia> : x.pagada ? <Insignia tono="ok">Crédito pagado</Insignia> : <Insignia tono="aviso">Debe · vence {fechaCorta(x.vence)}</Insignia>) },
    ...(p.puede.costos ? [{ titulo: 'Total', derecha: true, render: (x: Entrada) => bs(total(x)) }] : []),
  ];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Entradas"
      descripcion="Compras e ingresos de mercadería: suben el stock del depósito."
      icono={VscArrowDown}
      meta={`${filas.length} entrada${filas.length === 1 ? '' : 's'}`}
      acciones={
        p.puede.registrar && (
          <button
            type="button"
            onClick={() => setForm({ depositoId: p.depositosVisibles.length === 1 ? String(p.depositosVisibles[0].id) : '', proveedorId: '', fecha: hoyISO(), nroDocumento: '', condicion: 'contado', vence: '', lineas: [{ itemId: '', cantidad: '', costo: '' }] })}
            className="btn btn-md btn-primary"
          >
            <VscAdd className="h-4 w-4" /> Nueva entrada
          </button>
        )
      }
    >
      <TablaDatos barra={<FiltroDeposito value={depF} onChange={setDepF} />} filas={filas} columnas={columnas} clave={(x) => x.id} onFila={(x) => setDetalle(x.id)} busqueda={(x) => `${x.numero} ${x.nroDocumento} ${p.e.proveedores.find((v) => v.id === x.proveedorId)?.nombre ?? ''}`} placeholder="Buscar por número, documento o proveedor..." nombre="entradas" vacio="Todavía no hay entradas." />

      {form && (
        <ModalBase isOpen titulo="Nueva entrada" subtitulo="Registra lo que llegó y cuánto costó" icono={VscArrowDown} ancho="xl" onClose={() => setForm(null)} onSubmit={guardar} pie={<PieModal onCancelar={() => setForm(null)} texto="Registrar entrada" />}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <CampoFormulario etiqueta="Depósito" requerido>
              <Selector value={form.depositoId} onChange={(v) => set({ depositoId: v })} opciones={p.depositosVisibles.filter((d) => d.activo).map((d) => ({ id: d.id, label: d.nombre }))} />
            </CampoFormulario>
            <CampoFormulario etiqueta="Proveedor">
              <Selector value={form.proveedorId} onChange={(v) => set({ proveedorId: v })} placeholder="Sin proveedor" opciones={p.e.proveedores.map((v) => ({ id: v.id, label: v.nombre }))} />
            </CampoFormulario>
            <CampoFormulario etiqueta="Fecha" requerido>
              <input type="date" value={form.fecha} max={hoyISO()} onChange={(e) => set({ fecha: e.target.value })} className="campo" />
            </CampoFormulario>
            <CampoFormulario etiqueta="N.º de factura o nota">
              <input type="text" value={form.nroDocumento} maxLength={40} onChange={(e) => set({ nroDocumento: e.target.value })} className="campo" />
            </CampoFormulario>
            <CampoFormulario etiqueta="Pago">
              <SegmentedSwitch<'contado' | 'credito'>
                value={form.condicion}
                onChange={(v) => set({ condicion: v })}
                options={[
                  { value: 'contado', label: 'Contado' },
                  { value: 'credito', label: 'Crédito' },
                ]}
              />
            </CampoFormulario>
            {form.condicion === 'credito' && (
              <CampoFormulario etiqueta="Vence" requerido>
                <input type="date" value={form.vence} onChange={(e) => set({ vence: e.target.value })} className="campo" />
              </CampoFormulario>
            )}
          </div>
          <EditorLineas lineas={form.lineas} onChange={(l) => set({ lineas: l })} items={items} conCosto={p.puede.costos} />
        </ModalBase>
      )}

      {det && (
        <ModalBase isOpen titulo={`Entrada ${det.numero}`} subtitulo={`${fechaCorta(det.fecha)} · ${p.e.depositos.find((d) => d.id === det.depositoId)?.nombre ?? ''}`} icono={VscArrowDown} ancho="lg" onClose={() => setDetalle(null)}
          pie={
            <>
              {p.puede.registrar && det.condicion === 'credito' && !det.pagada && (
                <button type="button" onClick={async () => { const r = await p.a.marcarEntradaPagada(det.id); if (!r.ok) return toast.error('No se pudo marcar', r.error); toast.success('Entrada marcada como pagada'); }} className="btn btn-md btn-soft">
                  Marcar como pagada
                </button>
              )}
              <button type="button" onClick={() => setDetalle(null)} className="btn btn-md btn-secondary">Cerrar</button>
            </>
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Dato etiqueta="Proveedor">{p.e.proveedores.find((v) => v.id === det.proveedorId)?.nombre ?? '—'}</Dato>
            <Dato etiqueta="Documento">{det.nroDocumento || '—'}</Dato>
            <Dato etiqueta="Pago">{det.condicion === 'contado' ? 'Contado' : det.pagada ? 'Crédito, pagado' : `Crédito, vence ${fechaCorta(det.vence)}`}</Dato>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stroke font-bold uppercase text-body-color dark:border-stroke-dark">
              <tr>
                <th className="py-2">Ítem</th>
                <th className="py-2 text-right">Cantidad</th>
                {p.puede.costos && <th className="py-2 text-right">Costo unit.</th>}
                {p.puede.costos && <th className="py-2 text-right">Subtotal</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
              {det.items.map((l) => {
                const it = p.e.items.find((i) => i.id === l.itemId);
                return (
                  <tr key={l.itemId}>
                    <td className="py-2 font-bold">{it?.nombre}</td>
                    <td className="py-2 text-right">{cant(l.cantidad)} {it ? p.lista(it.unidadId).toLowerCase() : ''}</td>
                    {p.puede.costos && <td className="py-2 text-right">{bs(l.costoUnit)}</td>}
                    {p.puede.costos && <td className="py-2 text-right">{bs(l.cantidad * l.costoUnit)}</td>}
                  </tr>
                );
              })}
            </tbody>
            {p.puede.costos && (
              <tfoot>
                <tr className="border-t border-stroke dark:border-stroke-dark">
                  <td colSpan={3} className="py-2 text-right font-bold">Total</td>
                  <td className="py-2 text-right font-bold">{bs(total(det))}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default EntradasPage;
