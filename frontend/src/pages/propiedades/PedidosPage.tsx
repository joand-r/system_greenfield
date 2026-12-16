import React, { useEffect, useMemo, useState } from 'react';
import { VscAdd, VscArrowRight, VscBell, VscCheck, VscCircleSlash, VscInbox, VscListFlat, VscPass } from 'react-icons/vsc';
import { PaginaProp, Selector, PieModal, EditorLineas, CampoNota, lineasValidas, Dato, type LineaForm } from '../../components/propiedades/comunes';
import { TablaDatos, BotonFila } from '../../components/ui/TablaDatos';
import type { Columna, TonoFila } from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { Insignia, type TonoInsignia } from '../../components/ui/Insignia';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { cant, fechaCorta, siglas } from '../../components/propiedades/format';
import { hoyISO } from '../../utils/fecha';
import type { EstadoPedido, Pedido } from '../../components/propiedades/types';
import { etiquetaLote, ordenarLotes } from '../../components/propiedades/types';
import { Boton } from '../../components/ui/Boton';

const ESTADOS: Record<EstadoPedido, { texto: string; tono: TonoInsignia }> = {
  pendiente: { texto: 'Pendiente', tono: 'aviso' },
  aprobada: { texto: 'Aprobada', tono: 'info' },
  rechazada: { texto: 'Rechazada', tono: 'error' },
  atendida: { texto: 'Atendida', tono: 'ok' },
  cancelada: { texto: 'Cancelada', tono: 'neutro' },
};

type Filtro = 'todas' | EstadoPedido;

/** Color de la franja lateral de cada fila, igual que el de la insignia */
const TONO: Record<EstadoPedido, TonoFila> = { pendiente: 'aviso', aprobada: 'info', rechazada: 'peligro', atendida: 'ok', cancelada: 'neutro' };

/** Qué le toca a quien lee la lista, según el estado */
const SIGUIENTE: Partial<Record<EstadoPedido, string>> = { pendiente: 'Espera aprobación', aprobada: 'Falta entregar' };

/** "hoy", "mañana", "en 3 días", "hace 2 días" */
const cuando = (fecha: string, hoy: string): string => {
  const d = Math.round((new Date(`${fecha}T12:00:00`).getTime() - new Date(`${hoy}T12:00:00`).getTime()) / 86400000);
  if (d === 0) return 'hoy';
  if (d === 1) return 'mañana';
  if (d === -1) return 'ayer';
  return d > 0 ? `en ${d} días` : `hace ${-d} días`;
};

/** Avance de una solicitud: Pedida → Aprobada → Atendida (o rechazada / cancelada) */
const PasosPedido: React.FC<{ estado: EstadoPedido }> = ({ estado }) => {
  if (estado === 'rechazada' || estado === 'cancelada')
    return (
      <p className={`rounded-xl px-3 py-2 text-xs font-bold ${estado === 'rechazada' ? 'bg-red-500/10 text-red-700 dark:bg-red-500/20 dark:text-red-200' : 'bg-gray-light text-body-color dark:bg-white/10 dark:text-gray-200'}`}>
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
            <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${i <= actual ? 'bg-primary text-white dark:bg-emerald-600' : 'bg-gray-light text-body-color dark:bg-white/15 dark:text-gray-200'} ${i === actual && actual < 2 ? 'ring-4 ring-primary/20 dark:ring-emerald-400/30' : ''}`}>{i < actual || (i === actual && actual === 2) ? '✓' : i + 1}</span>
            <span className={`text-[13px] ${i === actual ? 'font-bold text-black dark:text-white' : i < actual ? 'font-semibold text-black/80 dark:text-gray-100' : 'text-body-color dark:text-gray-300'}`}>{t}</span>
          </span>
          {i < pasos.length - 1 && <span className={`mx-2 h-0.5 flex-1 rounded ${i < actual ? 'bg-primary dark:bg-emerald-600' : 'bg-stroke dark:bg-white/20'}`} />}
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
  const hayDe = (l: { itemId: number }) => (det ? p.depositosAlcance.filter((d) => d.propiedadId === det.propiedadId).reduce((s, d) => s + p.stockDe(d.id, l.itemId), 0) : 0);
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
  const abrir = (x: Pedido) => { setDetalle(x.id); setRechazo(''); setDepAtender(''); };
  const totalAlcance = p.e.pedidos.filter((x) => p.enAlcance(x.propiedadId)).length;

  const columnas: Columna<Pedido>[] = [
    {
      titulo: 'Solicitud',
      render: (x) => {
        const lote = x.loteId ? etiquetaLote(p.e.lotes.find((l) => l.id === x.loteId)) : null;
        return (
          <span className="block min-w-0">
            <span className="block truncate font-titulo text-sm font-bold">{x.labor || 'Sin detalle'}</span>
            <span className="block text-[11px] font-normal text-body-color dark:text-body-color-dark">{[x.numero, lote].filter(Boolean).join(' · ')}</span>
          </span>
        );
      },
    },
    {
      titulo: 'Insumos',
      render: (x) => (
        <span className="flex flex-wrap gap-1">
          {x.items.slice(0, 2).map((l) => {
            const it = p.e.items.find((o) => o.id === l.itemId);
            return <span key={l.itemId} className="rounded-md bg-gray-light px-1.5 py-0.5 text-[11px] font-semibold dark:bg-white/10">{`${it?.nombre ?? '—'} · ${cant(l.cantidad)} ${it ? p.lista(it.unidadId).toLowerCase() : ''}`.trim()}</span>;
          })}
          {x.items.length > 2 && <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-bold text-primary dark:bg-white/10 dark:text-white">+{x.items.length - 2} más</span>}
        </span>
      ),
    },
    {
      titulo: 'Pide',
      render: (x) => (
        <span className="block">
          <span className="block font-bold">{p.persona(x.solicitanteId)}</span>
          <span className="block text-[11px] text-body-color dark:text-body-color-dark">{p.propiedad(x.propiedadId)}</span>
        </span>
      ),
    },
    {
      titulo: 'Se necesita',
      render: (x) => {
        const abierta = x.estado === 'pendiente' || x.estado === 'aprobada';
        return abierta ? (
          <span className="block whitespace-nowrap">
            <span className={`block font-bold ${vencida(x) ? 'text-red-600 dark:text-red-400' : ''}`}>{cuando(x.fechaNecesaria, hoyISO())}</span>
            <span className="block text-[11px] text-body-color dark:text-body-color-dark">{fechaCorta(x.fechaNecesaria)}</span>
          </span>
        ) : (
          <span className="block whitespace-nowrap">
            <span className="block text-body-color dark:text-body-color-dark">Pedida</span>
            <span className="block text-[11px] text-body-color dark:text-body-color-dark">{fechaCorta(x.fecha)}</span>
          </span>
        );
      },
    },
    {
      titulo: 'Estado',
      render: (x) => (
        <span className="block">
          <Insignia tono={ESTADOS[x.estado].tono}>{ESTADOS[x.estado].texto}</Insignia>
          {SIGUIENTE[x.estado] && <span className="mt-1 block text-[11px] font-semibold text-body-color dark:text-body-color-dark">{SIGUIENTE[x.estado]}</span>}
        </span>
      ),
    },
  ];


  return (
    <PaginaProp
      titulo="Solicitud de insumos"
      descripcion="Pide lo que necesitas; se aprueba y el almacén lo entrega."
      icono={VscInbox}
      meta={pendientes ? `${pendientes} pendiente${pendientes === 1 ? '' : 's'}` : undefined}
      acciones={
        p.puede.pedir && (
          <Boton type="button" onClick={() => setForm({ propiedadId: p.propiedadPorDefecto, fechaNecesaria: hoyISO(), labor: '', equipoId: '', loteId: '', nota: '', lineas: [{ itemId: '', cantidad: '', detalle: '' }] })} >
            <VscAdd className="h-4 w-4" /> Nueva solicitud
          </Boton>
        )
      }
    >
      <TarjetasFiltro<Filtro>
        etiqueta="Filtrar solicitudes"
        valor={filtro}
        onChange={setFiltro}
        opciones={[
          { valor: 'pendiente', titulo: 'Pendientes', icono: VscBell, tono: 'aviso', cuenta: cuenta('pendiente') },
          { valor: 'aprobada', titulo: 'Por entregar', icono: VscCheck, tono: 'info', cuenta: cuenta('aprobada') },
          { valor: 'atendida', titulo: 'Atendidas', icono: VscPass, tono: 'ok', cuenta: cuenta('atendida') },
          { valor: 'rechazada', titulo: 'Rechazadas', icono: VscCircleSlash, tono: 'peligro', cuenta: cuenta('rechazada') },
          { valor: 'todas', titulo: 'Todas', icono: VscListFlat, tono: 'primario', cuenta: totalAlcance },
        ]}
      />

      <CampoBusqueda tamano="grande" value={busca} onChange={setBusca} placeholder="Buscar por número, persona o labor..." />

      <TablaDatos
        filas={filas}
        columnas={columnas}
        clave={(x) => x.id}
        nombre="solicitudes"
        onFila={abrir}
        colorFila={(x) => TONO[x.estado]}
        claseFila={(x) => (x.estado === 'rechazada' || x.estado === 'cancelada' ? 'opacity-70' : '')}
        acciones={(x) => <BotonFila icono={VscArrowRight} titulo="Ver solicitud" onClick={() => abrir(x)} />}
        tituloAcciones=""
        iconoVacio={VscInbox}
        vacio={p.e.pedidos.length === 0 ? 'Todavía no hay solicitudes.' : 'No hay solicitudes con ese filtro.'}
      />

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
                <Boton type="button" onClick={async () => { const r = await p.a.cancelarPedido(det.id); if (!r.ok) return toast.error('No se pudo cancelar', r.error); toast.success('Solicitud cancelada'); }} variante="secondary">Cancelar solicitud</Boton>
              )}
              <Boton type="button" onClick={() => setDetalle(null)} variante="secondary">Cerrar</Boton>
            </>
          }
        >
          <PasosPedido estado={det.estado} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Dato etiqueta="Pide">{p.persona(det.solicitanteId)}</Dato>
            <Dato etiqueta="Se necesita">
              {fechaCorta(det.fechaNecesaria)}
              {vencida(det) && <span className="ml-2 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-400/20 dark:text-amber-300">vencida</span>}
            </Dato>
            <Dato etiqueta="Para">{[det.labor, det.equipoId ? p.e.equipos.find((q) => q.id === det.equipoId)?.nombre : null, det.loteId ? etiquetaLote(p.e.lotes.find((l) => l.id === det.loteId)) : null].filter(Boolean).join(' · ') || '—'}</Dato>
          </div>
          {det.nota && <p className="whitespace-pre-wrap rounded-xl border border-stroke bg-gray-light p-3 text-xs dark:border-white/15 dark:bg-white/[0.06] dark:text-gray-100">{det.nota}</p>}
          {det.motivoRechazo && <p className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-200">Motivo del rechazo: {det.motivoRechazo}</p>}
          <div className="tabla-modal">
            <TablaDatos
              compacta
              sinMarco
              filas={det.items}
              clave={(l) => l.itemId}
              porPagina={1000}
              nombre="ítems"
              colorFila={(l) => (hayDe(l) < l.cantidad ? 'peligro' : 'ok')}
              columnas={[
                {
                  titulo: 'Ítem',
                  render: (l) => (
                    <>
                      <b>{p.e.items.find((i) => i.id === l.itemId)?.nombre}</b>
                      {l.detalle ? <span className="block text-[11px] font-normal text-body-color dark:text-body-color-dark">{l.detalle}</span> : null}
                    </>
                  ),
                },
                { titulo: 'Pide', derecha: true, render: (l) => { const it = p.e.items.find((i) => i.id === l.itemId); return <b className="text-sm">{cant(l.cantidad)} {it ? p.lista(it.unidadId).toLowerCase() : ''}</b>; } },
                {
                  titulo: 'Hay',
                  derecha: true,
                  render: (l) => (
                    <span className={`text-sm font-bold ${hayDe(l) < l.cantidad ? 'text-red-600 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
                      {cant(hayDe(l))} {p.lista(p.e.items.find((i) => i.id === l.itemId)?.unidadId ?? 0).toLowerCase()}
                      {hayDe(l) < l.cantidad && <span className="ml-1 text-[11px]">(no alcanza)</span>}
                    </span>
                  ),
                },
              ]}
            />
          </div>

          {det.estado === 'pendiente' && p.puede.aprobar && (
            <div className="space-y-3 bloque">
              <Boton type="button" onClick={async () => { const r = await p.a.resolverPedido(det.id, true); if (!r.ok) return toast.error('No se pudo aprobar', r.error); toast.success('Solicitud aprobada'); }}>Aprobar</Boton>
              <div className="flex flex-wrap items-end gap-2">
                <CampoFormulario etiqueta="O rechazar con un motivo" className="min-w-[14rem] flex-1">
                  <input type="text" value={rechazo} onChange={(e) => setRechazo(e.target.value)} className="campo" placeholder="Por qué se rechaza" />
                </CampoFormulario>
                <Boton type="button" variante="danger" onClick={async () => { const r = await p.a.resolverPedido(det.id, false, rechazo); if (!r.ok) return toast.warning('Falta el motivo', r.error); toast.success('Solicitud rechazada'); }}>Rechazar</Boton>
              </div>
            </div>
          )}
          {det.estado === 'aprobada' && p.puede.registrar && (
            <div className="flex flex-wrap items-end gap-2 bloque">
              <CampoFormulario etiqueta="Atender desde el depósito" className="min-w-[14rem] flex-1" ayuda="Se crea la salida y baja el stock.">
                <Selector value={depAtender} onChange={setDepAtender} opciones={p.depositosAlcance.filter((d) => d.propiedadId === det.propiedadId && d.activo).map((d) => ({ id: d.id, label: d.nombre }))} />
              </CampoFormulario>
              <Boton type="button" onClick={async () => { if (!depAtender) return toast.warning('Falta el depósito', 'Elige de dónde se entrega'); const r = await p.a.atenderPedido(det.id, Number(depAtender)); if (!r.ok) return toast.error('No se pudo atender', r.error); toast.success('Solicitud atendida', 'Se generó la salida'); }}>Entregar</Boton>
            </div>
          )}
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default PedidosPage;
