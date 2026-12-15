import React, { useEffect, useMemo, useState } from 'react';
import { VscAdd, VscInbox } from 'react-icons/vsc';
import { PaginaProp, Selector, PieModal, EditorLineas, CampoNota, lineasValidas, Dato, type LineaForm } from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Insignia, type TonoInsignia } from '../../components/ui/Insignia';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { cant, fechaCorta, siglas } from '../../components/propiedades/format';
import { hoyISO } from '../../utils/fecha';
import type { EstadoPedido, Pedido } from '../../components/propiedades/types';
import { etiquetaLote, ordenarLotes } from '../../components/propiedades/types';

const ESTADOS: Record<EstadoPedido, { texto: string; tono: TonoInsignia }> = {
  pendiente: { texto: 'Pendiente', tono: 'aviso' },
  aprobada: { texto: 'Aprobada', tono: 'info' },
  rechazada: { texto: 'Rechazada', tono: 'error' },
  atendida: { texto: 'Atendida', tono: 'ok' },
  cancelada: { texto: 'Cancelada', tono: 'neutro' },
};

type Filtro = 'todas' | EstadoPedido;

/** Franja de color de la tarjeta según el estado */
const FRANJA: Record<EstadoPedido, string> = {
  pendiente: 'border-l-amber-500',
  aprobada: 'border-l-sky-500',
  rechazada: 'border-l-red-500',
  atendida: 'border-l-emerald-600',
  cancelada: 'border-l-gray-400',
};

/** "hoy", "mañana", "en 3 días", "hace 2 días" */
const cuando = (fecha: string, hoy: string): string => {
  const d = Math.round((new Date(`${fecha}T12:00:00`).getTime() - new Date(`${hoy}T12:00:00`).getTime()) / 86400000);
  if (d === 0) return 'hoy';
  if (d === 1) return 'mañana';
  if (d === -1) return 'ayer';
  return d > 0 ? `en ${d} días` : `hace ${-d} días`;
};

const POR_VEZ = 24;

/** La lista va en orden: primero lo que sigue abierto (lo más urgente arriba), después lo ya resuelto */
const GRUPOS: { titulo: string; pista: string; incluye: (x: Pedido) => boolean }[] = [
  { titulo: 'Por atender', pista: 'lo más urgente primero', incluye: (x) => x.estado === 'pendiente' || x.estado === 'aprobada' },
  { titulo: 'Resueltas', pista: 'las más recientes primero', incluye: (x) => !(x.estado === 'pendiente' || x.estado === 'aprobada') },
];

/** Avance de una solicitud: Pedida → Aprobada → Atendida (o rechazada / cancelada) */
const PasosPedido: React.FC<{ estado: EstadoPedido }> = ({ estado }) => {
  if (estado === 'rechazada' || estado === 'cancelada')
    return (
      <p className={`rounded-xl px-3 py-2 text-xs font-bold ${estado === 'rechazada' ? 'bg-red-500/10 text-red-700 dark:text-red-300' : 'bg-gray-light text-body-color dark:bg-white/5'}`}>
        {estado === 'rechazada' ? 'Solicitud rechazada' : 'Solicitud cancelada'}
      </p>
    );
  const pasos = ['Pedida', 'Aprobada', 'Atendida'];
  const actual = estado === 'pendiente' ? 0 : estado === 'aprobada' ? 1 : 2;
  return (
    <ol className="flex items-center" aria-label="Avance de la solicitud">
      {pasos.map((t, i) => (
        <li key={t} className="flex flex-1 items-center last:flex-none">
          <span className="flex items-center gap-1.5">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${i <= actual ? 'bg-primary text-white dark:bg-emerald-600' : 'bg-gray-light text-body-color dark:bg-white/10'}`}>{i < actual || (i === actual && actual === 2) ? '✓' : i + 1}</span>
            <span className={`text-xs ${i === actual ? 'font-bold text-black dark:text-white' : 'text-body-color dark:text-body-color-dark'}`}>{t}</span>
          </span>
          {i < pasos.length - 1 && <span className={`mx-2 h-0.5 flex-1 rounded ${i < actual ? 'bg-primary dark:bg-emerald-600' : 'bg-stroke dark:bg-white/10'}`} />}
        </li>
      ))}
    </ol>
  );
};

/** Solicitud de insumos: el encargado pide, alguien aprueba y el almacén atiende (la atención genera la salida) */
export const PedidosPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [busca, setBusca] = useState('');
  const [ver, setVer] = useState(POR_VEZ);
  const [form, setForm] = useState<{ propiedadId: string; fechaNecesaria: string; labor: string; equipoId: string; loteId: string; nota: string; lineas: LineaForm[] } | null>(null);
  const [detalle, setDetalle] = useState<number | null>(null);
  const [rechazo, setRechazo] = useState('');
  const [depAtender, setDepAtender] = useState('');
  useEffect(() => {
    document.title = 'Solicitud de insumos | Propiedades';
  }, []);

  const filas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const abierta = (x: Pedido) => x.estado === 'pendiente' || x.estado === 'aprobada';
    return p.e.pedidos
      .filter((x) => p.enAlcance(x.propiedadId) && (filtro === 'todas' || x.estado === filtro))
      .filter((x) => !q || `${x.numero} ${p.persona(x.solicitanteId)} ${x.labor}`.toLowerCase().includes(q))
      // Primero lo que sigue abierto (lo más urgente arriba); después lo ya resuelto, lo más reciente primero
      .sort((a, b) => Number(abierta(b)) - Number(abierta(a)) || (abierta(a) ? a.fechaNecesaria.localeCompare(b.fechaNecesaria) : b.fecha.localeCompare(a.fecha) || b.id - a.id));
  }, [p.e.pedidos, p.idsActivos, filtro, busca]);
  const cuenta = (e: EstadoPedido) => p.e.pedidos.filter((x) => p.enAlcance(x.propiedadId) && x.estado === e).length;
  const det = detalle != null ? p.e.pedidos.find((x) => x.id === detalle) : null;
  const items = p.e.items.filter((i) => i.activo).map((i) => ({ id: i.id, nombre: i.nombre, unidad: p.lista(i.unidadId).toLowerCase(), sublabel: p.lista(i.categoriaId) }));
  const pendientes = p.e.pedidos.filter((x) => p.enAlcance(x.propiedadId) && x.estado === 'pendiente').length;
  const soyYo = (x: Pedido) => x.solicitanteId === p.e.miPersonalId;

  const crear = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    if (!form.propiedadId) return toast.warning('Falta la propiedad', 'Elige para qué propiedad es el pedido');
    if (!form.fechaNecesaria) return toast.warning('Falta la fecha', 'Indica para cuándo lo necesitas');
    if (form.fechaNecesaria < hoyISO()) return toast.warning('Fecha pasada', 'La fecha no puede ser anterior a hoy');
    if (!form.labor.trim()) return toast.warning('Falta la labor', 'Indica para qué lo necesitas');
    const lineas = lineasValidas(form.lineas).map((l) => ({ itemId: l.itemId, cantidad: l.cantidad, detalle: l.detalle }));
    if (!lineas.length) return toast.warning('Faltan ítems', 'Agrega al menos un ítem con su cantidad');
    const r = await p.a.crearPedido({ propiedadId: Number(form.propiedadId), solicitanteId: p.e.miPersonalId ?? 0, fecha: hoyISO(), fechaNecesaria: form.fechaNecesaria, labor: form.labor.trim(), equipoId: form.equipoId ? Number(form.equipoId) : null, loteId: form.loteId ? Number(form.loteId) : null, nota: form.nota.trim(), items: lineas });
    if (!r.ok) return toast.error('No se pudo enviar', r.error);
    toast.success('Solicitud enviada', 'Quien aprueba la verá como pendiente');
    setForm(null);
  };

  /** Sigue abierta y ya pasó el día en que se necesitaba */
  const vencida = (x: Pedido) => (x.estado === 'pendiente' || x.estado === 'aprobada') && x.fechaNecesaria < hoyISO();


  return (
    <PaginaProp
      titulo="Solicitud de insumos"
      descripcion="Pide lo que necesitas; se aprueba y el almacén lo entrega."
      icono={VscInbox}
      meta={pendientes ? `${pendientes} pendiente${pendientes === 1 ? '' : 's'}` : undefined}
      acciones={
        p.puede.pedir && (
          <button type="button" onClick={() => setForm({ propiedadId: p.propiedadPorDefecto, fechaNecesaria: hoyISO(), labor: '', equipoId: '', loteId: '', nota: '', lineas: [{ itemId: '', cantidad: '', detalle: '' }] })} className="btn btn-md btn-primary">
            <VscAdd className="h-4 w-4" /> Nueva solicitud
          </button>
        )
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedSwitch<Filtro>
          value={filtro}
          onChange={(v) => { setFiltro(v); setVer(POR_VEZ); }}
          options={[
            { value: 'todas', label: 'Todas' },
            { value: 'pendiente', label: `Pendientes${cuenta('pendiente') ? ` (${cuenta('pendiente')})` : ''}` },
            { value: 'aprobada', label: `Aprobadas${cuenta('aprobada') ? ` (${cuenta('aprobada')})` : ''}` },
            { value: 'atendida', label: 'Atendidas' },
            { value: 'rechazada', label: 'Rechazadas' },
          ]}
        />
        <CampoBusqueda value={busca} onChange={(v) => { setBusca(v); setVer(POR_VEZ); }} placeholder="Buscar solicitud..." className="w-full sm:w-64" />
      </div>

      {filas.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-body-color dark:text-body-color-dark">{p.e.pedidos.length === 0 ? 'Todavía no hay solicitudes.' : 'No hay solicitudes con ese filtro.'}</div>
      ) : (
        <div className="space-y-5">
          {GRUPOS.map((g) => {
            const grupo = filas.slice(0, ver).filter(g.incluye);
            if (grupo.length === 0) return null;
            return (
              <section key={g.titulo} className="space-y-2">
                <h2 className="flex items-baseline gap-2 text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
                  {g.titulo} <span className="font-normal normal-case">{g.pista}</span>
                </h2>
                <ol className="space-y-2">
                  {grupo.map((x, i) => {
                    const est = ESTADOS[x.estado];
                    const abierta = x.estado === 'pendiente' || x.estado === 'aprobada';
                    const tarde = vencida(x);
                    const para = [x.labor, x.loteId ? etiquetaLote(p.e.lotes.find((l) => l.id === x.loteId)) : null].filter(Boolean).join(' · ');
                    const resumen = x.items
                      .slice(0, 3)
                      .map((l) => {
                        const it = p.e.items.find((o) => o.id === l.itemId);
                        return `${it?.nombre ?? '—'} ${cant(l.cantidad)} ${it ? p.lista(it.unidadId).toLowerCase() : ''}`.trim();
                      })
                      .join(' · ');
                    return (
                      <li key={x.id}>
                        <button
                          type="button"
                          onClick={() => { setDetalle(x.id); setRechazo(''); setDepAtender(''); }}
                          className={`tarjeta flex w-full cursor-pointer items-center gap-3 border-l-4 px-4 py-3 text-left transition-shadow hover:shadow-lg ${FRANJA[x.estado]}`}
                        >
                          <span className="w-6 shrink-0 text-center font-titulo text-sm font-bold text-body-color dark:text-body-color-dark">{i + 1}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-x-2">
                              <span className="truncate font-titulo text-sm font-bold text-black dark:text-white">{para || 'Sin detalle'}</span>
                              <span className="text-[11px] text-body-color dark:text-body-color-dark">{x.numero} · {p.propiedad(x.propiedadId)}</span>
                            </span>
                            <span className="block truncate text-xs text-body-color dark:text-body-color-dark">
                              {resumen}
                              {x.items.length > 3 ? ` · +${x.items.length - 3} más` : ''}
                            </span>
                            <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">Pide: {p.persona(x.solicitanteId)}</span>
                          </span>
                          <span className="hidden shrink-0 text-right text-xs sm:block">
                            {abierta ? (
                              <span className={`block font-bold ${tarde ? 'text-red-600 dark:text-red-400' : 'text-black dark:text-white'}`}>{cuando(x.fechaNecesaria, hoyISO())}</span>
                            ) : (
                              <span className="block font-bold text-black dark:text-white">{fechaCorta(x.fecha)}</span>
                            )}
                            <span className="block text-[10px] text-body-color dark:text-body-color-dark">{abierta ? `se necesita el ${fechaCorta(x.fechaNecesaria)}` : 'pedida'}</span>
                          </span>
                          <span className="shrink-0"><Insignia tono={est.tono}>{est.texto}</Insignia></span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      )}
      {filas.length > ver && (
        <div className="text-center">
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setVer(ver + POR_VEZ)}>
            Ver más ({filas.length - ver})
          </button>
        </div>
      )}

      {form && (
        <ModalBase isOpen titulo="Nueva solicitud de insumos" subtitulo="Indica qué necesitas y para qué" icono={VscInbox} ancho="lg" onClose={() => setForm(null)} onSubmit={crear} pie={<PieModal onCancelar={() => setForm(null)} texto="Enviar solicitud" />}>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Propiedad" requerido>
              <Selector value={form.propiedadId} onChange={(v) => setForm({ ...form, propiedadId: v, equipoId: '', loteId: '' })} opciones={p.visibles.map((q) => ({ id: q.id, label: q.nombre }))} />
            </CampoFormulario>
            <CampoFormulario etiqueta="¿Para cuándo lo necesitas?" requerido>
              <input type="date" value={form.fechaNecesaria} min={hoyISO()} onChange={(e) => setForm({ ...form, fechaNecesaria: e.target.value })} className="campo" />
            </CampoFormulario>
            <CampoFormulario etiqueta="Labor / para qué" requerido className="sm:col-span-2">
              <input type="text" list="labores-ped" value={form.labor} maxLength={60} onChange={(e) => setForm({ ...form, labor: e.target.value })} className="campo" placeholder="Ej: Fumigación, arreglo de bebederos..." />
              <datalist id="labores-ped">
                {p.valores('labor').map((l) => (
                  <option key={l.id} value={l.nombre} />
                ))}
              </datalist>
            </CampoFormulario>
            <CampoFormulario etiqueta="Equipo">
              <Selector value={form.equipoId} onChange={(v) => setForm({ ...form, equipoId: v })} placeholder="Sin equipo" disabled={!form.propiedadId} opciones={p.e.equipos.filter((q) => q.propiedadId === Number(form.propiedadId) && q.estado !== 'baja').map((q) => ({ id: q.id, label: `${q.nombre} (${q.codigo})` }))} />
            </CampoFormulario>
            <CampoFormulario etiqueta="Lote">
              <Selector value={form.loteId} onChange={(v) => setForm({ ...form, loteId: v })} placeholder="Sin lote" disabled={!form.propiedadId} opciones={ordenarLotes(p.e.lotes.filter((l) => l.propiedadId === Number(form.propiedadId) && l.activo)).map((l) => ({ id: l.id, label: etiquetaLote(l) }))} />
            </CampoFormulario>
          </div>
          <CampoNota etiqueta="Observaciones" value={form.nota} onChange={(v) => setForm({ ...form, nota: v })} placeholder="Aclara lo que haga falta: urgencia, medidas, dónde entregarlo..." />
          <h3 className="border-b border-stroke pb-1.5 text-[11px] font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:text-body-color-dark">Lo que necesitas</h3>
          <EditorLineas lineas={form.lineas} onChange={(l) => setForm({ ...form, lineas: l })} items={items} conDetalle />
        </ModalBase>
      )}

      {det && (
        <ModalBase isOpen titulo={`Solicitud ${det.numero}`} subtitulo={`${fechaCorta(det.fecha)} · ${p.propiedad(det.propiedadId)}`} icono={VscInbox} ancho="lg" onClose={() => setDetalle(null)}
          pie={
            <>
              {det.estado === 'pendiente' && soyYo(det) && (
                <button type="button" onClick={async () => { const r = await p.a.cancelarPedido(det.id); if (!r.ok) return toast.error('No se pudo cancelar', r.error); toast.success('Solicitud cancelada'); }} className="btn btn-md btn-secondary">Cancelar solicitud</button>
              )}
              <button type="button" onClick={() => setDetalle(null)} className="btn btn-md btn-secondary">Cerrar</button>
            </>
          }
        >
          <PasosPedido estado={det.estado} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Dato etiqueta="Pide">{p.persona(det.solicitanteId)}</Dato>
            <Dato etiqueta="Se necesita">{fechaCorta(det.fechaNecesaria)}</Dato>
            <Dato etiqueta="Para">{[det.labor, det.equipoId ? p.e.equipos.find((q) => q.id === det.equipoId)?.nombre : null, det.loteId ? etiquetaLote(p.e.lotes.find((l) => l.id === det.loteId)) : null].filter(Boolean).join(' · ') || '—'}</Dato>
          </div>
          {det.nota && <p className="whitespace-pre-wrap rounded-xl bg-gray-light p-3 text-xs dark:bg-white/5">{det.nota}</p>}
          {det.motivoRechazo && <p className="rounded-xl bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">Motivo del rechazo: {det.motivoRechazo}</p>}
          <ul className="divide-y divide-stroke text-xs dark:divide-stroke-dark">
            {det.items.map((l) => {
              const it = p.e.items.find((i) => i.id === l.itemId);
              const hay = p.depositosAlcance.filter((d) => d.propiedadId === det.propiedadId).reduce((s, d) => s + p.stockDe(d.id, l.itemId), 0);
              return (
                <li key={l.itemId} className="flex items-center justify-between gap-3 py-2.5">
                  <span><b className="text-black dark:text-white">{it?.nombre}</b>{l.detalle ? <span className="block text-[11px] text-body-color dark:text-body-color-dark">{l.detalle}</span> : null}</span>
                  <span className="text-body-color dark:text-body-color-dark">
                    pide {cant(l.cantidad)} {it ? p.lista(it.unidadId).toLowerCase() : ''} · hay {cant(hay)}
                    {hay < l.cantidad && <span className="ml-1 font-bold text-red-600 dark:text-red-400">(no alcanza)</span>}
                  </span>
                </li>
              );
            })}
          </ul>

          {det.estado === 'pendiente' && p.puede.aprobar && (
            <div className="space-y-3 rounded-2xl border border-stroke p-3 dark:border-stroke-dark">
              <button type="button" className="btn btn-md btn-primary" onClick={async () => { const r = await p.a.resolverPedido(det.id, true); if (!r.ok) return toast.error('No se pudo aprobar', r.error); toast.success('Solicitud aprobada'); }}>Aprobar</button>
              <div className="flex flex-wrap items-end gap-2">
                <CampoFormulario etiqueta="O rechazar con un motivo" className="min-w-[14rem] flex-1">
                  <input type="text" value={rechazo} onChange={(e) => setRechazo(e.target.value)} className="campo" placeholder="Por qué se rechaza" />
                </CampoFormulario>
                <button type="button" className="btn btn-md btn-danger" onClick={async () => { const r = await p.a.resolverPedido(det.id, false, rechazo); if (!r.ok) return toast.warning('Falta el motivo', r.error); toast.success('Solicitud rechazada'); }}>Rechazar</button>
              </div>
            </div>
          )}
          {det.estado === 'aprobada' && p.puede.registrar && (
            <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-stroke p-3 dark:border-stroke-dark">
              <CampoFormulario etiqueta="Atender desde el depósito" className="min-w-[14rem] flex-1" ayuda="Se crea la salida y baja el stock.">
                <Selector value={depAtender} onChange={setDepAtender} opciones={p.depositosAlcance.filter((d) => d.propiedadId === det.propiedadId && d.activo).map((d) => ({ id: d.id, label: d.nombre }))} />
              </CampoFormulario>
              <button type="button" className="btn btn-md btn-primary" onClick={async () => { if (!depAtender) return toast.warning('Falta el depósito', 'Elige de dónde se entrega'); const r = await p.a.atenderPedido(det.id, Number(depAtender)); if (!r.ok) return toast.error('No se pudo atender', r.error); toast.success('Solicitud atendida', 'Se generó la salida'); }}>Entregar</button>
            </div>
          )}
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default PedidosPage;
