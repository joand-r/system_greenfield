import React, { useEffect, useState } from 'react';
import { VscSymbolMisc } from 'react-icons/vsc';
import { PaginaProp, Selector, PieModal } from '../../components/propiedades/comunes';
import { FotoCampo } from '../../components/propiedades/campos/FotoCampo';
import { ModalKardexItem } from '../../components/propiedades/modales/ModalKardexItem';
import { ModalBase } from '../../components/ui/ModalBase';
import { ImagenAmpliable } from '../../components/ui/VisorArchivo';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { TablaDatos, EstadoPill, type Columna, BotonEditar } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { cant } from '../../components/propiedades/dominio/format';
import type { ClaseItem, CompatItem, Item } from '../../components/propiedades/types';
import { BotonNuevo } from '../../components/ui/Boton';

interface Form {
  id?: number;
  nombre: string;
  clase: ClaseItem;
  categoriaId: string;
  unidadId: string;
  stockMinimo: string;
  unidadCompraId: string;
  contenido: string;
  seguirEnvases: boolean;
  depositoHabitualId: string;
  ubicacion: string;
  compatModo: 'generico' | 'especifico';
  compatClases: number[];
  compatEquipos: number[];
  descripcion: string;
  fotoUrl: string | null;
  activo: boolean;
}

const Bloque: React.FC<{ n: number; titulo: string; children: React.ReactNode }> = ({ n, titulo, children }) => (
  <section className="space-y-3">
    <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] text-white">
        {n}
      </span>
      {titulo}
    </h3>
    {children}
  </section>
);

export const ItemsPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [form, setForm] = useState<Form | null>(null);
  const [kardexDe, setKardexDe] = useState<number | null>(null);
  useEffect(() => {
    document.title = 'Ítems | Propiedades';
  }, []);

  const nuevo = (): Form => ({
    nombre: '',
    clase: 'consumible',
    categoriaId: '',
    unidadId: String(p.valores('unidad_medida')[0]?.id ?? ''),
    stockMinimo: '0',
    unidadCompraId: '',
    contenido: '',
    seguirEnvases: false,
    depositoHabitualId: '',
    ubicacion: '',
    compatModo: 'generico',
    compatClases: [],
    compatEquipos: [],
    descripcion: '',
    fotoUrl: null,
    activo: true,
  });
  const abrirEditar = (i: Item) =>
    setForm({
      id: i.id,
      nombre: i.nombre,
      clase: i.clase,
      categoriaId: String(i.categoriaId),
      unidadId: String(i.unidadId),
      stockMinimo: String(i.stockMinimo),
      unidadCompraId: i.envase ? String(i.envase.unidadCompraId) : '',
      contenido: i.envase ? String(i.envase.contenido) : '',
      seguirEnvases: i.envase?.seguirEnvases ?? false,
      depositoHabitualId: i.depositoHabitualId ? String(i.depositoHabitualId) : '',
      ubicacion: i.ubicacion,
      compatModo: i.compat ? 'especifico' : 'generico',
      compatClases: i.compat?.claseIds ?? [],
      compatEquipos: i.compat?.equipoIds ?? [],
      descripcion: i.descripcion,
      fotoUrl: i.fotoUrl,
      activo: i.activo,
    });
  const set = (parche: Partial<Form>) => setForm((f) => (f ? { ...f, ...parche } : f));

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    if (!form.categoriaId || !form.unidadId)
      return toast.warning('Faltan datos', 'Elige la categoría y la unidad de medida');
    if (form.compatModo === 'especifico' && !form.compatClases.length && !form.compatEquipos.length)
      return toast.warning(
        'Falta indicar para qué equipos sirve',
        'Marca al menos una clase o un equipo, o elige "Genérico"',
      );
    const conEnvase = form.clase === 'consumible' && !!form.unidadCompraId;
    if (conEnvase && !(Number(form.contenido) > 0))
      return toast.warning('Falta el contenido del envase', 'Indica cuánto contiene cada envase, o quita el envase');
    const r = await p.a.guardarItem({
      id: form.id,
      nombre: form.nombre,
      clase: form.clase,
      categoriaId: Number(form.categoriaId),
      unidadId: Number(form.unidadId),
      stockMinimo: Number(form.stockMinimo) || 0,
      envase: conEnvase
        ? {
            unidadCompraId: Number(form.unidadCompraId),
            contenido: Number(form.contenido),
            seguirEnvases: form.seguirEnvases,
          }
        : null,
      depositoHabitualId: form.depositoHabitualId ? Number(form.depositoHabitualId) : null,
      ubicacion: form.depositoHabitualId ? form.ubicacion.trim() : '',
      compat: form.compatModo === 'especifico' ? { claseIds: form.compatClases, equipoIds: form.compatEquipos } : null,
      descripcion: form.descripcion.trim(),
      fotoUrl: form.fotoUrl,
      activo: form.activo,
    });
    if (!r.ok) return toast.error('No se pudo guardar', r.error);
    toast.success(form.id ? 'Ítem actualizado' : 'Ítem creado');
    setForm(null);
  };

  const textoCompat = (c: CompatItem) => {
    const n = c.claseIds.length + c.equipoIds.length;
    const uno = c.claseIds.length
      ? `${p.lista(c.claseIds[0])} (todas)`
      : (p.e.equipos.find((q) => q.id === c.equipoIds[0])?.codigo ?? 'un equipo');
    return n === 1 ? `para ${uno}` : `para ${n} clases/equipos`;
  };
  const alternar = (lista: number[], id: number) =>
    lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id];

  const columnas: Columna<Item>[] = [
    {
      titulo: 'Ítem',
      render: (i) => (
        <div className="flex items-center gap-3">
          {i.fotoUrl ? (
            <ImagenAmpliable
              src={i.fotoUrl}
              alt={i.nombre}
              claseBoton="block shrink-0"
              className="h-9 w-9 rounded-lg border border-black/10 object-cover dark:border-white/10"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-light text-body-color dark:bg-white/10">
              <VscSymbolMisc className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <p className="font-bold text-primary dark:text-white">{i.nombre}</p>
            <p className="text-[11px] text-body-color dark:text-body-color-dark">
              {i.codigo} · {i.clase === 'herramienta' ? 'Herramienta' : 'Consumible'}
              {i.compat ? ` · ${textoCompat(i.compat)}` : ''}
            </p>
          </div>
        </div>
      ),
    },
    { titulo: 'Categoría', render: (i) => p.lista(i.categoriaId) },
    { titulo: 'Mínimo', derecha: true, render: (i) => `${cant(i.stockMinimo)} ${p.lista(i.unidadId).toLowerCase()}` },
    {
      titulo: 'Envase',
      render: (i) => (i.envase ? `${p.lista(i.envase.unidadCompraId)} de ${cant(i.envase.contenido)}` : '—'),
    },
    {
      titulo: 'Depósito habitual',
      render: (i) =>
        i.depositoHabitualId ? (p.e.depositos.find((d) => d.id === i.depositoHabitualId)?.nombre ?? '—') : '—',
    },
    {
      titulo: 'Estado',
      render: (i) => <EstadoPill tono={i.activo ? 'ok' : 'neutro'}>{i.activo ? 'Activo' : 'Desactivado'}</EstadoPill>,
    },
  ];

  const unidad = form ? p.lista(Number(form.unidadId)).toLowerCase() : '';
  const envase = form && form.unidadCompraId ? p.lista(Number(form.unidadCompraId)).toLowerCase() : '';
  const envaseListo = !!form && !!form.unidadCompraId && Number(form.contenido) > 0;

  return (
    <PaginaProp
      titulo="Ítems"
      descripcion="Los consumibles y herramientas que manejas. Se comparten entre todas las propiedades."
      icono={VscSymbolMisc}
      sinPropiedad
      meta={`${p.e.items.length} ítem${p.e.items.length === 1 ? '' : 's'}`}
      acciones={p.puede.registrar && <BotonNuevo onClick={() => setForm(nuevo())}>Nuevo ítem</BotonNuevo>}
    >
      <TablaDatos
        filas={p.e.items}
        columnas={columnas}
        colorFila={(i) => (i.activo ? 'ok' : 'neutro')}
        claseFila={(i) => (i.activo ? '' : 'opacity-60')}
        onFila={(i) => setKardexDe(i.id)}
        acciones={(i) =>
          p.puede.registrar ? <BotonEditar titulo={`Editar ${i.nombre}`} onClick={() => abrirEditar(i)} /> : null
        }
        clave={(i) => i.id}
        busqueda={(i) => `${i.nombre} ${i.codigo} ${p.lista(i.categoriaId)} ${i.descripcion}`}
        placeholder="Buscar ítem, código o categoría..."
        nombre="ítems"
        vacio="Todavía no hay ítems registrados."
      />

      {form && (
        <ModalBase
          isOpen
          titulo={form.id ? 'Editar ítem' : 'Nuevo ítem'}
          subtitulo="Un ítem desactivado deja de ofrecerse, pero su historial se conserva"
          icono={VscSymbolMisc}
          ancho="lg"
          onClose={() => setForm(null)}
          onSubmit={guardar}
          pie={<PieModal onCancelar={() => setForm(null)} />}
        >
          <Bloque n={1} titulo="Qué es">
            <CampoFormulario etiqueta="Nombre" requerido>
              <input
                type="text"
                value={form.nombre}
                maxLength={120}
                onChange={(e) => set({ nombre: e.target.value })}
                className="campo"
                placeholder="Ej: Diésel, Aceite 15W-40, Motosierra Stihl MS 382"
                autoFocus
              />
            </CampoFormulario>
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoFormulario
                etiqueta="Clase"
                requerido
                ayuda={form.clase === 'consumible' ? 'Se gasta al usarlo.' : 'Se presta y se devuelve.'}
              >
                <SegmentedSwitch<ClaseItem>
                  value={form.clase}
                  onChange={(v) =>
                    set({
                      clase: v,
                      categoriaId: '',
                      ...(v === 'herramienta' ? { unidadCompraId: '', contenido: '', seguirEnvases: false } : {}),
                    })
                  }
                  options={[
                    { value: 'consumible', label: 'Consumible (se gasta)' },
                    { value: 'herramienta', label: 'Herramienta' },
                  ]}
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Categoría" requerido>
                <Selector
                  value={form.categoriaId}
                  onChange={(v) => set({ categoriaId: v })}
                  opciones={p
                    .valores(form.clase === 'consumible' ? 'cat_consumible' : 'cat_herramienta')
                    .map((l) => ({ id: l.id, label: l.nombre }))}
                />
              </CampoFormulario>
            </div>
          </Bloque>

          <Bloque n={2} titulo="Cómo se cuenta">
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoFormulario etiqueta="Unidad de medida" requerido>
                <Selector
                  value={form.unidadId}
                  onChange={(v) => set({ unidadId: v })}
                  placeholder="Elige la unidad"
                  opciones={p.valores('unidad_medida').map((l) => ({ id: l.id, label: l.nombre }))}
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Stock mínimo de alerta" ayuda="Total de todos los depósitos.">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.stockMinimo}
                  onChange={(e) => set({ stockMinimo: e.target.value })}
                  className="campo"
                />
              </CampoFormulario>
            </div>
            {form.clase === 'consumible' && (
              <div className="space-y-3 rounded-2xl bg-gray-light/70 p-4 dark:bg-white/5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <CampoFormulario etiqueta="Unidad de compra">
                    <Selector
                      value={form.unidadCompraId}
                      onChange={(v) =>
                        set(v ? { unidadCompraId: v } : { unidadCompraId: '', contenido: '', seguirEnvases: false })
                      }
                      placeholder="Barril, balde, caja, bolsa..."
                      opciones={p.valores('unidad_compra').map((l) => ({ id: l.id, label: l.nombre }))}
                    />
                  </CampoFormulario>
                  <CampoFormulario
                    etiqueta={envase ? `Contenido de cada ${envase}` : 'Contenido por unidad de compra'}
                    ayuda={envase && unidad ? `Medido en ${unidad}.` : undefined}
                  >
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.contenido}
                      disabled={!form.unidadCompraId}
                      onChange={(e) => set({ contenido: e.target.value })}
                      className="campo disabled:opacity-50"
                      placeholder="Ej: 208"
                    />
                  </CampoFormulario>
                </div>
                <label
                  className={`flex items-start gap-2 text-xs font-bold text-black dark:text-white ${envaseListo ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                >
                  <input
                    type="checkbox"
                    checked={form.seguirEnvases}
                    disabled={!envaseListo}
                    onChange={(e) => set({ seguirEnvases: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[#06402B]"
                  />
                  <span>
                    Seguir cada envase
                    <span className="block text-[11px] font-normal text-body-color dark:text-body-color-dark">
                      Muestra cuántos envases hay en cada depósito.
                    </span>
                  </span>
                </label>
                <p className="text-[11px] text-body-color dark:text-body-color-dark">
                  Déjalo vacío si compras y consumes en la misma unidad.
                </p>
              </div>
            )}
          </Bloque>

          <Bloque n={3} titulo="Dónde se guarda">
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoFormulario etiqueta="Depósito habitual">
                <Selector
                  value={form.depositoHabitualId}
                  onChange={(v) => set(v ? { depositoHabitualId: v } : { depositoHabitualId: '', ubicacion: '' })}
                  placeholder="Ninguno"
                  opciones={p.e.depositos.map((d) => ({
                    id: d.id,
                    label: `${d.nombre} (${p.propiedad(d.propiedadId)})`,
                  }))}
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Ubicación en ese depósito">
                <input
                  type="text"
                  value={form.ubicacion}
                  disabled={!form.depositoHabitualId}
                  maxLength={80}
                  onChange={(e) => set({ ubicacion: e.target.value })}
                  className="campo disabled:opacity-50"
                  placeholder="Estante A-2, gaveta P-3..."
                />
              </CampoFormulario>
            </div>
          </Bloque>

          <Bloque n={4} titulo="Detalles (opcionales)">
            <CampoFormulario etiqueta="Uso / compatibilidad">
              <SegmentedSwitch<'generico' | 'especifico'>
                value={form.compatModo}
                onChange={(v) => set({ compatModo: v })}
                options={[
                  { value: 'generico', label: 'Genérico — cualquier equipo' },
                  { value: 'especifico', label: 'Específico — ciertos equipos o clases' },
                ]}
              />
            </CampoFormulario>
            {form.compatModo === 'especifico' && (
              <div className="space-y-3 rounded-2xl bg-gray-light/70 p-4 dark:bg-white/5">
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-body-color dark:text-body-color-dark">
                    Clases completas (ej. todas las pulverizadoras)
                  </p>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {p.valores('clase_equipo').map((c) => (
                      <label
                        key={c.id}
                        className="flex cursor-pointer items-center gap-2 text-xs text-black dark:text-white"
                      >
                        <input
                          type="checkbox"
                          checked={form.compatClases.includes(c.id)}
                          onChange={() => set({ compatClases: alternar(form.compatClases, c.id) })}
                          className="h-4 w-4 accent-[#06402B]"
                        />
                        {c.nombre}{' '}
                        <span className="text-[10px] text-body-color dark:text-body-color-dark">(todas)</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-body-color dark:text-body-color-dark">
                    Equipos puntuales
                  </p>
                  {p.e.equipos.filter((x) => x.estado !== 'baja').length ? (
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {p.e.equipos
                        .filter((x) => x.estado !== 'baja')
                        .map((x) => (
                          <label
                            key={x.id}
                            className="flex cursor-pointer items-center gap-2 text-xs text-black dark:text-white"
                          >
                            <input
                              type="checkbox"
                              checked={form.compatEquipos.includes(x.id)}
                              onChange={() => set({ compatEquipos: alternar(form.compatEquipos, x.id) })}
                              className="h-4 w-4 accent-[#06402B]"
                            />
                            <span className="font-bold">{x.codigo}</span> {x.nombre}
                          </label>
                        ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-body-color dark:text-body-color-dark">
                      Aún no hay equipos. Se habilitan desde Activos.
                    </p>
                  )}
                </div>
                <p className="text-[11px] text-body-color dark:text-body-color-dark">
                  Si se entrega a otro equipo, el sistema avisa y pide confirmación.
                </p>
              </div>
            )}
            <CampoFormulario etiqueta="Descripción / código de parte">
              <textarea
                value={form.descripcion}
                maxLength={300}
                rows={2}
                onChange={(e) => set({ descripcion: e.target.value })}
                className="campo resize-none"
                placeholder="Medidas, marca, número de parte..."
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Foto">
              <FotoCampo
                value={form.fotoUrl}
                onChange={(v) => set({ fotoUrl: v })}
                onError={(m) => toast.warning('No se pudo usar la imagen', m)}
              />
            </CampoFormulario>
          </Bloque>

          {form.id != null && (
            <label className="flex cursor-pointer items-center gap-2 border-t border-stroke pt-3 text-xs font-bold text-black dark:border-stroke-dark dark:text-white">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => set({ activo: e.target.checked })}
                className="h-4 w-4 accent-[#06402B]"
              />
              Ítem activo
            </label>
          )}
        </ModalBase>
      )}
      {kardexDe != null && <ModalKardexItem itemId={kardexDe} onClose={() => setKardexDe(null)} />}
    </PaginaProp>
  );
};

export default ItemsPage;
