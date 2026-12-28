import React, { useEffect, useMemo, useState } from 'react';
import { VscArrowUp } from 'react-icons/vsc';
import {
  PaginaProp,
  Selector,
  PieModal,
  EditorLineas,
  lineasValidas,
  Dato,
  type LineaForm,
  FiltroDeposito,
} from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { Insignia } from '../../components/ui/Insignia';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { cant, fechaCorta } from '../../components/propiedades/dominio/format';
import { hoyISO } from '../../utils/fecha';
import type { Salida } from '../../components/propiedades/types';
import { etiquetaLote, ordenarLotes } from '../../components/propiedades/types';
import { Boton, BotonNuevo } from '../../components/ui/Boton';
import {
  CampoEntregadoA,
  normalizarNombre,
  type OpcionPersona,
} from '../../components/propiedades/campos/CampoEntregadoA';

interface Form {
  depositoId: string;
  fecha: string;
  entregadoA: string;
  personaId: number | null;
  destino: 'equipo' | 'campamento';
  nota: string;
  equipoId: string;
  loteId: string;
  labor: string;
  lineas: LineaForm[];
  confirmaCompat: boolean;
}

export const SalidasPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [form, setForm] = useState<Form | null>(null);
  const [depF, setDepF] = useState('');
  const [detalle, setDetalle] = useState<number | null>(null);
  const [anulando, setAnulando] = useState('');
  const [devol, setDevol] = useState<Record<number, string>>({});
  useEffect(() => {
    document.title = 'Salidas | Propiedades';
  }, []);

  const filas = useMemo(
    () =>
      p.e.salidas
        .filter((x) => p.enVisibles(p.e.depositos.find((d) => d.id === x.depositoId)?.propiedadId))
        .filter((x) => !depF || x.depositoId === Number(depF))
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    [p.e.salidas, p.e.depositos, p.visibles, depF],
  );
  const set = (parche: Partial<Form>) => setForm((f) => (f ? { ...f, ...parche } : f));
  const depForm = form?.depositoId ? p.e.depositos.find((d) => d.id === Number(form.depositoId)) : undefined;

  const { opcionesPersonal, nombresUsados } = useMemo(() => {
    const propId = depForm?.propiedadId;
    if (!propId) return { opcionesPersonal: [] as OpcionPersona[], nombresUsados: [] as string[] };
    const etiquetaTipo = { jornalero: 'Jornalero', operador: 'Operador', externo: 'Externo' } as const;
    const delCampo = p.e.personas
      .filter((r) => r.activo && (r.tipo === 'externo' || r.propiedadId === propId))
      .map<OpcionPersona>((r) => ({
        nombre: r.nombre,
        personaId: r.id,
        detalle: etiquetaTipo[r.tipo],
        externo: r.tipo === 'externo',
      }));
    const vistos = new Set(delCampo.map((o) => normalizarNombre(o.nombre)));
    const designados = (p.e.propiedades.find((q) => q.id === propId)?.personalIds ?? [])
      .map((id) => p.persona(id))
      .filter((n) => n && n !== '—' && !vistos.has(normalizarNombre(n)))
      .map<OpcionPersona>((n) => ({ nombre: n, personaId: null }));
    const cuenta = new Map<string, { nombre: string; n: number }>();
    p.e.salidas.forEach((x) => {
      const dep = p.e.depositos.find((d) => d.id === x.depositoId);
      const nombre = x.entregadoA.trim();
      if (!nombre || dep?.propiedadId !== propId) return;
      const k = normalizarNombre(nombre);
      cuenta.set(k, { nombre: cuenta.get(k)?.nombre ?? nombre, n: (cuenta.get(k)?.n ?? 0) + 1 });
    });
    const usados = [...cuenta.values()]
      .sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre))
      .map((x) => x.nombre);
    return {
      opcionesPersonal: [...delCampo, ...designados].sort((a, b) => a.nombre.localeCompare(b.nombre)),
      nombresUsados: usados,
    };
  }, [depForm?.propiedadId, p]);
  const items = p.e.items
    .filter((i) => i.activo)
    .map((i) => ({
      id: i.id,
      nombre: i.nombre,
      unidad: p.lista(i.unidadId).toLowerCase(),
      sublabel: p.lista(i.categoriaId),
    }));
  const incompatibles = (() => {
    const eq =
      form?.destino === 'equipo' && form.equipoId ? p.e.equipos.find((q) => q.id === Number(form.equipoId)) : undefined;
    if (!form || !eq) return [] as string[];
    return lineasValidas(form.lineas)
      .map((l) => p.e.items.find((i) => i.id === l.itemId))
      .filter(
        (i) =>
          i?.compat &&
          !i.compat.equipoIds.includes(eq.id) &&
          !(eq.claseId != null && i.compat.claseIds.includes(eq.claseId)),
      )
      .map((i) => i!.nombre);
  })();
  const det = detalle != null ? p.e.salidas.find((x) => x.id === detalle) : null;

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    if (!form.depositoId) return toast.warning('Falta el depósito', 'Elige de qué depósito sale');
    if (!form.entregadoA.trim()) return toast.warning('Falta a quién se entrega', 'Escribe el nombre de quien recibe');
    if (form.destino === 'equipo' && !form.equipoId)
      return toast.warning('Falta el equipo', 'Elige para qué equipo es la salida');
    const lineas = lineasValidas(form.lineas);
    if (!lineas.length) return toast.warning('Faltan ítems', 'Agrega al menos un ítem con su cantidad');
    if (incompatibles.length && !form.confirmaCompat)
      return toast.warning('Revisa la compatibilidad', 'Marca "Entregar de todos modos" para continuar');
    const r = await p.a.registrarSalida({
      depositoId: Number(form.depositoId),
      fecha: form.fecha,
      responsableId: null,
      entregadoA: form.entregadoA.trim(),
      personaId: form.personaId,
      destino: form.destino,
      nota: form.destino === 'campamento' ? form.nota.trim() : '',
      equipoId: form.destino === 'equipo' ? Number(form.equipoId) : null,
      loteId: form.loteId ? Number(form.loteId) : null,
      labor: form.labor.trim(),
      items: lineas.map((l) => ({ itemId: l.itemId, cantidad: l.cantidad, devuelto: 0 })),
    });
    if (!r.ok) return toast.error('No se pudo registrar', r.error);
    toast.success('Salida registrada', 'El stock del depósito ya se actualizó');
    setForm(null);
  };

  const destino = (s: Salida) =>
    [
      s.destino === 'campamento'
        ? ['Campamento', s.nota].filter(Boolean).join(': ')
        : s.equipoId
          ? p.e.equipos.find((q) => q.id === s.equipoId)?.nombre
          : null,
      s.loteId ? etiquetaLote(p.e.lotes.find((l) => l.id === s.loteId)) : null,
      s.labor || null,
    ]
      .filter(Boolean)
      .join(' · ') || '—';
  const pendientes = (s: Salida) =>
    s.items.filter((l) => p.e.items.find((i) => i.id === l.itemId)?.clase === 'herramienta' && l.devuelto < l.cantidad)
      .length;

  const columnas: Columna<Salida>[] = [
    { titulo: 'Salida', render: (s) => <span className="font-bold text-primary dark:text-white">{s.numero}</span> },
    { titulo: 'Fecha', render: (s) => fechaCorta(s.fecha) },
    { titulo: 'Depósito', render: (s) => p.e.depositos.find((d) => d.id === s.depositoId)?.nombre ?? '—' },
    { titulo: 'Entregado a', render: (s) => s.entregadoA || '—' },
    { titulo: 'Para', render: (s) => destino(s) },
    {
      titulo: 'Estado',
      render: (s) =>
        s.estado === 'anulada' ? (
          <Insignia tono="error">Anulada</Insignia>
        ) : pendientes(s) ? (
          <Insignia tono="aviso">Herramienta por devolver</Insignia>
        ) : (
          <Insignia tono="ok">Emitida</Insignia>
        ),
    },
  ];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Salidas"
      descripcion="Entregas del depósito: bajan el stock. Las herramientas se devuelven."
      icono={VscArrowUp}
      meta={`${filas.length} salida${filas.length === 1 ? '' : 's'}`}
      acciones={
        p.puede.registrar && (
          <BotonNuevo
            onClick={() =>
              setForm({
                depositoId: p.depositosVisibles.length === 1 ? String(p.depositosVisibles[0].id) : '',
                fecha: hoyISO(),
                entregadoA: '',
                personaId: null,
                destino: 'equipo',
                nota: '',
                equipoId: '',
                loteId: '',
                labor: '',
                lineas: [{ itemId: '', cantidad: '' }],
                confirmaCompat: false,
              })
            }
          >
            Nueva salida
          </BotonNuevo>
        )
      }
    >
      <TablaDatos
        barra={<FiltroDeposito value={depF} onChange={setDepF} />}
        filas={filas}
        columnas={columnas}
        clave={(s) => s.id}
        onFila={(s) => {
          setDetalle(s.id);
          setAnulando('');
          setDevol({});
        }}
        busqueda={(s) => `${s.numero} ${s.entregadoA} ${destino(s)}`}
        placeholder="Buscar por número, persona o destino..."
        nombre="salidas"
        vacio="Todavía no hay salidas."
      />

      {form && (
        <ModalBase
          isOpen
          titulo="Nueva salida"
          subtitulo="Registra lo que se entrega y a quién"
          icono={VscArrowUp}
          ancho="xl"
          onClose={() => setForm(null)}
          onSubmit={guardar}
          pie={<PieModal onCancelar={() => setForm(null)} texto="Registrar salida" />}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <CampoFormulario etiqueta="Depósito" requerido>
              <Selector
                value={form.depositoId}
                onChange={(v) => set({ depositoId: v, equipoId: '', loteId: '', personaId: null })}
                opciones={p.depositosVisibles.filter((d) => d.activo).map((d) => ({ id: d.id, label: d.nombre }))}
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
            <CampoFormulario etiqueta="Entregado a" requerido>
              <CampoEntregadoA
                value={form.entregadoA}
                onChange={(entregadoA, personaId) => set({ entregadoA, personaId })}
                personal={opcionesPersonal}
                usados={nombresUsados}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Para" requerido>
              <SegmentedSwitch<'equipo' | 'campamento'>
                aria-label="Destino de la salida"
                value={form.destino}
                onChange={(v) => set({ destino: v, equipoId: '', nota: '', confirmaCompat: false })}
                options={[
                  { value: 'equipo', label: 'Equipo' },
                  { value: 'campamento', label: 'Campamento' },
                ]}
              />
            </CampoFormulario>
            {form.destino === 'equipo' ? (
              <CampoFormulario etiqueta="Equipo" requerido>
                <Selector
                  value={form.equipoId}
                  onChange={(v) => set({ equipoId: v, confirmaCompat: false })}
                  placeholder="Elige el equipo"
                  opciones={p.e.equipos
                    .filter((q) => q.propiedadId === depForm?.propiedadId && q.estado !== 'baja')
                    .map((q) => ({ id: q.id, label: q.nombre }))}
                />
              </CampoFormulario>
            ) : (
              <CampoFormulario etiqueta="Nota">
                <input
                  type="text"
                  value={form.nota}
                  maxLength={200}
                  onChange={(e) => set({ nota: e.target.value })}
                  className="campo"
                />
              </CampoFormulario>
            )}
            <CampoFormulario etiqueta="Lote">
              <Selector
                value={form.loteId}
                onChange={(v) => set({ loteId: v })}
                placeholder="Ninguno"
                opciones={ordenarLotes(p.e.lotes.filter((l) => l.propiedadId === depForm?.propiedadId && l.activo)).map(
                  (l) => ({ id: l.id, label: etiquetaLote(l) }),
                )}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Labor" ayuda="Elige una sugerida o escribe otra.">
              <input
                type="text"
                list="labores"
                value={form.labor}
                maxLength={60}
                onChange={(e) => set({ labor: e.target.value })}
                className="campo"
              />
              <datalist id="labores">
                {p.valores('labor').map((l) => (
                  <option key={l.id} value={l.nombre} />
                ))}
              </datalist>
            </CampoFormulario>
          </div>
          <EditorLineas
            lineas={form.lineas}
            onChange={(l) => set({ lineas: l, confirmaCompat: false })}
            items={items}
            soloConStock
            textoSinDeposito="Elige primero el depósito de donde sale."
            disponible={form.depositoId ? (id) => p.stockDe(Number(form.depositoId), id) : undefined}
          />
          {incompatibles.length > 0 && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              <p className="font-bold">Este equipo no está en la compatibilidad de: {incompatibles.join(', ')}.</p>
              <label className="mt-1.5 flex cursor-pointer items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  checked={form.confirmaCompat}
                  onChange={(e) => set({ confirmaCompat: e.target.checked })}
                  className="h-4 w-4 accent-[#06402B]"
                />
                Entregar de todos modos
              </label>
            </div>
          )}
        </ModalBase>
      )}

      {det && (
        <ModalBase
          isOpen
          titulo={`Salida ${det.numero}`}
          subtitulo={`${fechaCorta(det.fecha)} · ${p.e.depositos.find((d) => d.id === det.depositoId)?.nombre ?? ''}`}
          icono={VscArrowUp}
          ancho="lg"
          onClose={() => setDetalle(null)}
          pie={
            <Boton type="button" onClick={() => setDetalle(null)} variante="secondary">
              Cerrar
            </Boton>
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Dato etiqueta="Entregado a">{det.entregadoA || '—'}</Dato>
            <Dato etiqueta="Para">{destino(det)}</Dato>
            <Dato etiqueta="Estado">{det.estado === 'anulada' ? 'Anulada' : 'Emitida'}</Dato>
          </div>
          {det.estado === 'anulada' && (
            <p className="rounded-xl bg-red-500/10 p-3 text-xs font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-200">
              Motivo de la anulación: {det.motivoAnulacion}
            </p>
          )}
          <div className="tabla-modal">
            <TablaDatos
              compacta
              sinMarco
              filas={det.items}
              clave={(l) => l.itemId}
              porPagina={1000}
              nombre="ítems"
              tituloAcciones="Devolver"
              columnas={[
                { titulo: 'Ítem', render: (l) => <b>{p.e.items.find((i) => i.id === l.itemId)?.nombre}</b> },
                {
                  titulo: 'Cantidad',
                  derecha: true,
                  render: (l) => {
                    const it = p.e.items.find((i) => i.id === l.itemId);
                    return `${cant(l.cantidad)} ${it ? p.lista(it.unidadId).toLowerCase() : ''}`;
                  },
                },
                {
                  titulo: 'Devuelto',
                  derecha: true,
                  render: (l) =>
                    l.devuelto > 0 ? <span className="text-primary dark:text-white">{cant(l.devuelto)}</span> : '—',
                },
              ]}
              acciones={
                det.estado === 'emitida' && p.puede.registrar
                  ? (l) => {
                      const it = p.e.items.find((i) => i.id === l.itemId);
                      const resta = l.cantidad - l.devuelto;
                      return resta > 0 ? (
                        <span className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            max={resta}
                            placeholder={String(resta)}
                            value={devol[l.itemId] ?? ''}
                            onChange={(e) => setDevol({ ...devol, [l.itemId]: e.target.value })}
                            className="campo campo-sm w-20"
                            aria-label={`Cantidad a devolver de ${it?.nombre}`}
                          />
                          <Boton
                            type="button"
                            variante="soft"
                            tamano="sm"
                            onClick={async () => {
                              const r = await p.a.devolverItem(det.id, l.itemId, Number(devol[l.itemId] || resta));
                              if (!r.ok) return toast.error('No se pudo devolver', r.error);
                              toast.success('Devolución registrada');
                              setDevol({ ...devol, [l.itemId]: '' });
                            }}
                          >
                            Devolver
                          </Boton>
                        </span>
                      ) : null;
                    }
                  : undefined
              }
            />
          </div>
          {det.estado === 'emitida' && p.puede.registrar && (
            <div className="space-y-2 bloque">
              <CampoFormulario
                etiqueta="Anular esta salida"
                ayuda="El stock vuelve al depósito. Queda el registro con el motivo."
              >
                <input
                  type="text"
                  value={anulando}
                  onChange={(e) => setAnulando(e.target.value)}
                  placeholder="Motivo de la anulación"
                  className="campo"
                />
              </CampoFormulario>
              <Boton
                type="button"
                variante="danger"
                tamano="sm"
                onClick={async () => {
                  const r = await p.a.anularSalida(det.id, anulando);
                  if (!r.ok) return toast.warning('Falta el motivo', r.error);
                  toast.success('Salida anulada');
                  setAnulando('');
                }}
              >
                Anular salida
              </Boton>
            </div>
          )}
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default SalidasPage;
