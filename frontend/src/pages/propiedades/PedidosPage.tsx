import React, { useEffect, useMemo, useState } from 'react';
import { VscAdd, VscArrowRight, VscBell, VscCheck, VscCircleSlash, VscClose, VscInbox, VscListFlat, VscPass } from 'react-icons/vsc';
import { PaginaProp, Selector, PieModal, CampoNota, lineasValidas, type LineaForm } from '../../components/propiedades/comunes';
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
import { Boton, BotonIcono } from '../../components/ui/Boton';
import { Chip } from '../../components/ui/Controles';
import SearchableSelect from '../../components/ui/SearchableSelect';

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

/** Fecha ISO + n días */
const sumarDias = (iso: string, n: number): string => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Bloque numerado del formulario: da orden y deja claro qué va en cada parte */
const Seccion: React.FC<{ n: number; titulo: string; children: React.ReactNode }> = ({ n, titulo, children }) => (
  <section className="space-y-3 border-t border-stroke/70 pt-4 first:border-t-0 first:pt-0 dark:border-white/10">
    <h3 className="flex items-center gap-2.5 font-titulo text-sm font-bold text-black dark:text-white">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white dark:bg-emerald-600">{n}</span>
      {titulo}
    </h3>
    {children}
  </section>
);

type OpcionInsumo = { id: number; nombre: string; unidad: string; sublabel: string };

/** Insumos que se piden: una tarjeta numerada por cada uno, con su cantidad y unidad a la vista */
const LineasPedido: React.FC<{ lineas: LineaForm[]; onChange: (l: LineaForm[]) => void; items: OpcionInsumo[] }> = ({ lineas, onChange, items }) => {
  const poner = (i: number, parte: Partial<LineaForm>) => onChange(lineas.map((l, k) => (k === i ? { ...l, ...parte } : l)));
  return (
    <div className="space-y-2.5">
      {lineas.map((l, i) => {
        const it = items.find((x) => String(x.id) === l.itemId);
        return (
          <div key={i} className="flex items-start gap-3 rounded-2xl border border-stroke bg-white p-3 dark:border-white/15 dark:bg-white/[0.06]">
            <span className="mt-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary dark:bg-white/15 dark:text-white">{i + 1}</span>
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_9.5rem]">
              <SearchableSelect
                placeholder="Busca el insumo..."
                value={l.itemId}
                options={items.filter((x) => String(x.id) === l.itemId || !lineas.some((o) => o.itemId === String(x.id))).map((x) => ({ id: x.id, label: x.nombre, sublabel: x.sublabel }))}
                onChange={(v) => poner(i, { itemId: v })}
              />
              <div className="relative">
                <input type="number" min="0" step="any" value={l.cantidad} onChange={(ev) => poner(i, { cantidad: ev.target.value })} className="campo pr-16" placeholder="Cantidad" aria-label="Cantidad" />
                <span className="pointer-events-none absolute right-3 top-1/2 max-w-[3.5rem] -translate-y-1/2 truncate text-[11px] font-bold text-body-color dark:text-gray-300">{it?.unidad ?? ''}</span>
              </div>
              <input type="text" value={l.detalle ?? ''} maxLength={80} onChange={(ev) => poner(i, { detalle: ev.target.value })} className="campo campo-sm sm:col-span-2" placeholder="Detalle (marca, medida...), opcional" aria-label="Detalle" />
            </div>
            <BotonIcono etiqueta="Quitar insumo" icono={VscClose} tono="peligro" onClick={() => onChange(lineas.filter((_, k) => k !== i))} />
          </div>
        );
      })}
      <Boton type="button" variante="soft" icono={VscAdd} onClick={() => onChange([...lineas, { itemId: '', cantidad: '', costo: '', detalle: '' }])}>Agregar otro insumo</Boton>
    </div>
  );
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
  /** "2 atrasadas": siguen abiertas y ya pasó el día en que se necesitaban */
  const atrasadas = (e: EstadoPedido) => {
    const n = p.e.pedidos.filter((x) => p.enAlcance(x.propiedadId) && x.estado === e && vencida(x)).length;
    return n ? `${n} atrasada${n === 1 ? '' : 's'}` : undefined;
  };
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
          { valor: 'pendiente', titulo: 'Pendientes', icono: VscBell, tono: 'aviso', cuenta: cuenta('pendiente'), detalle: atrasadas('pendiente') },
          { valor: 'aprobada', titulo: 'Por entregar', icono: VscCheck, tono: 'info', cuenta: cuenta('aprobada'), detalle: atrasadas('aprobada') },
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
          <Seccion n={1} titulo="¿Dónde y para cuándo?">
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoFormulario etiqueta="Propiedad" requerido>
                <Selector value={form.propiedadId} onChange={(v) => setForm({ ...form, propiedadId: v, equipoId: '', loteId: '' })} opciones={p.visibles.map((q) => ({ id: q.id, label: q.nombre }))} />
              </CampoFormulario>
              <CampoFormulario etiqueta="¿Para cuándo lo necesitas?" requerido>
                <input type="date" value={form.fechaNecesaria} min={hoyISO()} onChange={(e) => setForm({ ...form, fechaNecesaria: e.target.value })} className="campo" />
              </CampoFormulario>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Fechas rápidas">
              {[['Hoy', 0], ['Mañana', 1], ['En 3 días', 3], ['En una semana', 7]].map(([t, n]) => (
                <Chip key={t as string} tamano="sm" activo={form.fechaNecesaria === sumarDias(hoyISO(), n as number)} onClick={() => setForm({ ...form, fechaNecesaria: sumarDias(hoyISO(), n as number) })}>{t}</Chip>
              ))}
            </div>
          </Seccion>

          <Seccion n={2} titulo="¿Para qué es?">
            <CampoFormulario etiqueta="Labor" requerido>
              <input type="text" list="labores-ped" value={form.labor} maxLength={60} onChange={(e) => setForm({ ...form, labor: e.target.value })} className="campo" placeholder="Ej: Fumigación, arreglo de bebederos..." />
              <datalist id="labores-ped">
                {p.valores('labor').map((l) => (
                  <option key={l.id} value={l.nombre} />
                ))}
              </datalist>
            </CampoFormulario>
            {p.valores('labor').length > 0 && (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Labores frecuentes">
                {p.valores('labor').slice(0, 6).map((l) => (
                  <Chip key={l.id} tamano="sm" activo={form.labor === l.nombre} onClick={() => setForm({ ...form, labor: l.nombre })}>{l.nombre}</Chip>
                ))}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoFormulario etiqueta="Equipo">
                <Selector value={form.equipoId} onChange={(v) => setForm({ ...form, equipoId: v })} placeholder="Sin equipo" disabled={!form.propiedadId} opciones={p.e.equipos.filter((q) => q.propiedadId === Number(form.propiedadId) && q.estado !== 'baja').map((q) => ({ id: q.id, label: `${q.nombre} (${q.codigo})` }))} />
              </CampoFormulario>
              <CampoFormulario etiqueta="Lote">
                <Selector value={form.loteId} onChange={(v) => setForm({ ...form, loteId: v })} placeholder="Sin lote" disabled={!form.propiedadId} opciones={ordenarLotes(p.e.lotes.filter((l) => l.propiedadId === Number(form.propiedadId) && l.activo)).map((l) => ({ id: l.id, label: etiquetaLote(l) }))} />
              </CampoFormulario>
            </div>
          </Seccion>

          <Seccion n={3} titulo="Lo que necesitas">
            <LineasPedido lineas={form.lineas} onChange={(l) => setForm({ ...form, lineas: l })} items={items} />
          </Seccion>

          <CampoNota etiqueta="Observaciones" filas={3} value={form.nota} onChange={(v) => setForm({ ...form, nota: v })} placeholder="Aclara lo que haga falta: urgencia, medidas, dónde entregarlo..." />
        </ModalBase>
      )}

      {det && (() => {
        const abiertaDet = det.estado === 'pendiente' || det.estado === 'aprobada';
        const equipo = det.equipoId ? p.e.equipos.find((q) => q.id === det.equipoId)?.nombre : null;
        const lote = det.loteId ? etiquetaLote(p.e.lotes.find((l) => l.id === det.loteId)) : null;
        const sinStock = abiertaDet ? det.items.filter((l) => hayDe(l) < l.cantidad).length : 0;
        const quien = p.persona(det.solicitanteId);
        return (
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
            {/* Quién pide y para cuándo */}
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-stroke bg-white p-3.5 dark:border-white/15 dark:bg-white/[0.06]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white dark:bg-emerald-600">{siglas(quien)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-titulo text-base font-bold text-black dark:text-white">{quien}</span>
                <span className="block truncate text-xs text-body-color dark:text-gray-300">{det.labor || 'Sin detalle'}</span>
              </span>
              <span className="text-right">
                <Insignia tono={ESTADOS[det.estado].tono}>{ESTADOS[det.estado].texto}</Insignia>
                <span className="mt-1.5 block text-[10px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">Se necesita</span>
                <span className={`block text-sm font-bold ${vencida(det) ? 'text-red-600 dark:text-red-400' : 'text-black dark:text-white'}`}>
                  {abiertaDet ? cuando(det.fechaNecesaria, hoyISO()) : fechaCorta(det.fechaNecesaria)}
                  {abiertaDet && <span className="ml-1.5 text-[11px] font-semibold text-body-color dark:text-gray-300">· {fechaCorta(det.fechaNecesaria)}</span>}
                </span>
              </span>
            </div>

            <PasosPedido estado={det.estado} />

            {(equipo || lote || det.nota || det.motivoRechazo) && (
              <div className="space-y-2">
                {(equipo || lote) && (
                  <div className="flex flex-wrap gap-1.5">
                    {equipo && <span className="rounded-lg bg-gray-light px-2 py-1 text-xs font-semibold dark:bg-white/10 dark:text-gray-100">Equipo: {equipo}</span>}
                    {lote && <span className="rounded-lg bg-gray-light px-2 py-1 text-xs font-semibold dark:bg-white/10 dark:text-gray-100">Lote: {lote}</span>}
                  </div>
                )}
                {det.nota && <p className="whitespace-pre-wrap rounded-xl border border-stroke bg-gray-light p-3 text-xs dark:border-white/15 dark:bg-white/[0.06] dark:text-gray-100">{det.nota}</p>}
                {det.motivoRechazo && <p className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-200">Motivo del rechazo: {det.motivoRechazo}</p>}
              </div>
            )}

            {/* Lo que se pide, con lo que hay en el depósito */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">Insumos pedidos ({det.items.length})</p>
              <ul className="space-y-2">
                {det.items.map((l) => {
                  const it = p.e.items.find((i) => i.id === l.itemId);
                  const uni = it ? p.lista(it.unidadId).toLowerCase() : '';
                  const hay = hayDe(l);
                  const alcanza = hay >= l.cantidad;
                  const pct = l.cantidad > 0 ? Math.min(100, Math.round((hay / l.cantidad) * 100)) : 100;
                  return (
                    <li key={l.itemId} className={`overflow-hidden rounded-xl border bg-white dark:bg-white/[0.06] ${abiertaDet && !alcanza ? 'border-red-300 dark:border-red-400/40' : 'border-stroke dark:border-white/15'}`}>
                      <div className="flex items-center gap-3 px-3 py-2.5">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-black dark:text-white">{it?.nombre ?? '—'}</span>
                          {l.detalle ? <span className="block truncate text-[11px] text-body-color dark:text-gray-300">{l.detalle}</span> : null}
                        </span>
                        <span className="shrink-0 rounded-lg bg-primary/10 px-2.5 py-1 text-sm font-bold text-primary dark:bg-white/10 dark:text-white">{cant(l.cantidad)} {uni}</span>
                      </div>
                      {abiertaDet && (
                        <div className="border-t border-stroke/70 bg-gray-light/50 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]">
                          <div className="h-1.5 overflow-hidden rounded-full bg-stroke dark:bg-white/15" role="img" aria-label={`Hay ${pct}% de lo pedido`}>
                            <div className={`h-full rounded-full ${alcanza ? 'bg-emerald-600' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
                          </div>
                          <p className={`mt-1 text-[11px] font-bold ${alcanza ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600 dark:text-red-300'}`}>
                            {alcanza ? `Hay ${cant(hay)} ${uni} en el depósito` : `Hay ${cant(hay)} ${uni} · faltan ${cant(l.cantidad - hay)}`}
                          </p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Qué hacer ahora */}
            {det.estado === 'pendiente' && p.puede.aprobar && (
              <div className="space-y-3 bloque">
                <p className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">¿Qué haces con esta solicitud?</p>
                {sinStock > 0 && <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">{sinStock === 1 ? 'Un insumo no alcanza' : `${sinStock} insumos no alcanzan`} con el stock actual.</p>}
                <Boton type="button" anchoCompleto icono={VscCheck} onClick={async () => { const r = await p.a.resolverPedido(det.id, true); if (!r.ok) return toast.error('No se pudo aprobar', r.error); toast.success('Solicitud aprobada'); }}>Aprobar solicitud</Boton>
                <div className="flex flex-wrap items-end gap-2 border-t border-stroke/70 pt-3 dark:border-white/10">
                  <CampoFormulario etiqueta="O rechazar con un motivo" className="min-w-[14rem] flex-1">
                    <input type="text" value={rechazo} onChange={(e) => setRechazo(e.target.value)} className="campo" placeholder="Por qué se rechaza" />
                  </CampoFormulario>
                  <Boton type="button" variante="danger" icono={VscCircleSlash} onClick={async () => { const r = await p.a.resolverPedido(det.id, false, rechazo); if (!r.ok) return toast.warning('Falta el motivo', r.error); toast.success('Solicitud rechazada'); }}>Rechazar</Boton>
                </div>
              </div>
            )}
            {det.estado === 'aprobada' && p.puede.registrar && (
              <div className="space-y-3 bloque">
                <p className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">Falta entregar</p>
                {sinStock > 0 && <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">{sinStock === 1 ? 'Un insumo no alcanza' : `${sinStock} insumos no alcanzan`} con el stock actual.</p>}
                <div className="flex flex-wrap items-end gap-2">
                  <CampoFormulario etiqueta="Entregar desde el depósito" className="min-w-[14rem] flex-1" ayuda="Se crea la salida y baja el stock.">
                    <Selector value={depAtender} onChange={setDepAtender} opciones={p.depositosAlcance.filter((d) => d.propiedadId === det.propiedadId && d.activo).map((d) => ({ id: d.id, label: d.nombre }))} />
                  </CampoFormulario>
                  <Boton type="button" icono={VscPass} onClick={async () => { if (!depAtender) return toast.warning('Falta el depósito', 'Elige de dónde se entrega'); const r = await p.a.atenderPedido(det.id, Number(depAtender)); if (!r.ok) return toast.error('No se pudo atender', r.error); toast.success('Solicitud atendida', 'Se generó la salida'); }}>Entregar</Boton>
                </div>
              </div>
            )}
          </ModalBase>
        );
      })()}
    </PaginaProp>
  );
};

export default PedidosPage;
