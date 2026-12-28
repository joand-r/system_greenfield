import React, { useEffect, useState } from 'react';
import { VscAdd, VscClose, VscSplitHorizontal, VscSymbolField } from 'react-icons/vsc';
import { PaginaProp, Selector, PieModal, Dato } from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Insignia } from '../../components/ui/Insignia';
import { TablaDatos, type Columna, BotonEditar } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades, type DatosPropiedades } from '../../services/propiedades/usePropiedades';
import { bs, cant, fechaCorta } from '../../components/propiedades/dominio/format';
import { estaDividido, ordenarLotes, type Lote } from '../../components/propiedades/types';
import { Boton, BotonIcono, BotonNuevo } from '../../components/ui/Boton';

const gastoLote = (p: DatosPropiedades, loteId: number) => {
  const ids = new Set([loteId, ...p.e.lotes.filter((l) => l.padreId === loteId).map((l) => l.id)]);
  let insumos = 0;
  p.e.salidas
    .filter((s) => s.estado === 'emitida' && s.loteId != null && ids.has(s.loteId))
    .forEach((s) => s.items.forEach((l) => (insumos += (l.cantidad - l.devuelto) * p.costo(l.itemId))));
  let combustible = 0;
  p.e.cargas
    .filter((c) => c.loteId != null && ids.has(c.loteId))
    .forEach((c) => (combustible += c.litros * p.costo(c.itemId)));
  return { insumos, combustible, total: insumos + combustible };
};

interface ParteNueva {
  codigo: string;
  sup: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

interface FormLote {
  id?: number;
  propiedadId: string;
  codigo: string;
  esSublote?: boolean;
  superficieHa: string;
  usoId: string;
  activo: boolean;
  campanaId: string;
  cultivoId: string;
}

export const LotesPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [lote, setLote] = useState<FormLote | null>(null);
  const [detalle, setDetalle] = useState<number | null>(null);
  const [dividir, setDividir] = useState<{ loteId: number; partes: ParteNueva[] } | null>(null);
  useEffect(() => {
    document.title = 'Lotes | Propiedades';
  }, []);

  const lotes = p.e.lotes.filter((l) => p.enAlcance(l.propiedadId));
  const abierta = p.e.campanas.find((c) => c.estado === 'abierta');
  const det = detalle != null ? p.e.lotes.find((l) => l.id === detalle) : null;
  const cultivoActual = (l: Lote) => {
    const x = abierta ? p.e.lotesCampana.find((q) => q.loteId === l.id && q.campanaId === abierta.id) : undefined;
    return x ? p.lista(x.cultivoId) : null;
  };
  const nuevoLote = (): FormLote => {
    const propiedadId = p.propiedadPorDefecto;
    return {
      propiedadId,
      codigo: '',
      superficieHa: '',
      usoId: '',
      activo: true,
      campanaId: abierta ? String(abierta.id) : '',
      cultivoId: '',
    };
  };
  const editarLote = (l: Lote): FormLote => {
    const x = abierta ? p.e.lotesCampana.find((q) => q.loteId === l.id && q.campanaId === abierta.id) : undefined;
    return {
      id: l.id,
      propiedadId: String(l.propiedadId),
      codigo: l.codigo,
      esSublote: l.padreId != null,
      superficieHa: String(l.superficieHa),
      usoId: l.usoId ? String(l.usoId) : '',
      activo: l.activo,
      campanaId: abierta ? String(abierta.id) : '',
      cultivoId: x ? String(x.cultivoId) : '',
    };
  };

  const armarPartes = (madre: Lote, n: number): ParteNueva[] => {
    const usados = new Set(p.e.lotes.filter((l) => l.propiedadId === madre.propiedadId).map((l) => l.codigo));
    const asignado = p.e.lotes.filter((l) => l.padreId === madre.id).reduce((s, l) => s + l.superficieHa, 0);
    const libre = Math.max(0, r2(madre.superficieHa - asignado));
    const base = Math.floor((libre / n) * 100) / 100;
    const partes: ParteNueva[] = [];
    let letra = 0;
    for (let i = 0; i < n; i++) {
      let codigo = '';
      do {
        codigo = `${madre.codigo}-${String.fromCharCode(65 + (letra % 26))}${letra >= 26 ? Math.floor(letra / 26) : ''}`;
        letra++;
      } while (usados.has(codigo));
      usados.add(codigo);
      partes.push({ codigo, sup: String(i === n - 1 ? r2(libre - base * (n - 1)) : base) });
    }
    return partes;
  };

  const guardarLote = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!lote) return;
    if (!lote.propiedadId) return toast.warning('Falta la propiedad', 'Elige a qué propiedad pertenece el lote');
    if (!lote.codigo.trim()) return toast.warning('Falta el código', 'Escribe el código del lote (ej: LT-21)');
    if (lote.cultivoId && !lote.campanaId)
      return toast.warning('Falta la campaña', 'Elige en qué campaña se siembra ese cultivo');
    const r = await p.a.guardarLote({
      id: lote.id,
      propiedadId: Number(lote.propiedadId),
      codigo: lote.codigo,
      nombre: '',
      superficieHa: Number(lote.superficieHa) || 0,
      usoId: lote.usoId ? Number(lote.usoId) : null,
      activo: lote.activo,
    });
    if (!r.ok) return toast.error('No se pudo guardar', r.error);
    if (lote.cultivoId && lote.campanaId && r.id != null) {
      const rc = await p.a.guardarLoteCampana({
        loteId: r.id,
        campanaId: Number(lote.campanaId),
        cultivoId: Number(lote.cultivoId),
        siembra: null,
        cosecha: null,
      });
      if (!rc.ok) return toast.error('El lote se guardó, pero no el cultivo', rc.error);
    }
    toast.success(lote.id ? 'Lote actualizado' : 'Lote creado');
    setLote(null);
  };

  const colLotes: Columna<Lote>[] = [
    {
      titulo: 'Lote',
      render: (l) => (
        <div className={l.padreId != null ? 'pl-5' : ''}>
          <p className="whitespace-nowrap font-bold text-primary dark:text-white">
            {l.padreId != null && <span className="mr-1 font-normal text-body-color">└</span>}
            {l.codigo}
          </p>
        </div>
      ),
    },
    { titulo: 'Propiedad', render: (l) => p.propiedad(l.propiedadId) },
    {
      titulo: 'Superficie',
      derecha: true,
      render: (l) =>
        estaDividido(p.e.lotes, l.id) ? (
          <div>
            <p>{cant(l.superficieHa)} ha</p>
            <p className="text-[11px] text-body-color dark:text-body-color-dark">
              {plural(p.e.lotes.filter((h) => h.padreId === l.id).length, 'sublote', 'sublotes')}
            </p>
          </div>
        ) : (
          `${cant(l.superficieHa)} ha`
        ),
    },
    { titulo: 'Uso', render: (l) => p.lista(l.usoId) },
    {
      titulo: abierta ? `Cultivo (${abierta.nombre})` : 'Cultivo',
      render: (l) =>
        estaDividido(p.e.lotes, l.id) ? (
          <span className="text-body-color dark:text-body-color-dark">Por sublote</span>
        ) : (
          (cultivoActual(l) ?? '—')
        ),
    },
    ...(p.puede.costos
      ? [{ titulo: 'Gasto acumulado', derecha: true, render: (l: Lote) => bs(gastoLote(p, l.id).total) }]
      : []),
    {
      titulo: 'Estado',
      render: (l) => <Insignia tono={l.activo ? 'ok' : 'neutro'}>{l.activo ? 'Activo' : 'Desactivado'}</Insignia>,
    },
    {
      titulo: 'Acciones',
      derecha: true,
      render: (l) =>
        p.puede.lotesRegistrar ? (
          <span className="flex justify-end gap-1.5">
            {l.padreId == null && l.activo && (
              <BotonIcono
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDividir({ loteId: l.id, partes: armarPartes(l, 2) });
                }}
                etiqueta={`Dividir ${l.codigo}`}
                tono="primario"
              >
                <VscSplitHorizontal className="h-4 w-4" />
              </BotonIcono>
            )}
            <BotonEditar
              titulo={`Editar ${l.codigo}`}
              onClick={(e) => {
                e.stopPropagation();
                setLote(editarLote(l));
              }}
            />
          </span>
        ) : null,
    },
  ];

  return (
    <PaginaProp
      titulo="Lotes"
      descripcion="Los lotes de cada propiedad, qué se siembra en cada campaña y cuánto se gasta."
      icono={VscSymbolField}
      meta={`${lotes.length} lote${lotes.length === 1 ? '' : 's'}`}
      acciones={p.puede.lotesRegistrar && <BotonNuevo onClick={() => setLote(nuevoLote())}>Nuevo lote</BotonNuevo>}
    >
      <TablaDatos
        filas={ordenarLotes(lotes)}
        columnas={colLotes}
        clave={(l) => l.id}
        onFila={(l) => setDetalle(l.id)}
        busqueda={(l) => `${l.codigo} ${cultivoActual(l) ?? ''}`}
        placeholder="Buscar lote o cultivo..."
        nombre="lotes"
        vacio='Todavía no hay lotes. Crea el primero con "Nuevo lote".'
      />

      {lote && (
        <ModalBase
          isOpen
          titulo={lote.id ? 'Editar lote' : 'Nuevo lote'}
          icono={VscSymbolField}
          onClose={() => setLote(null)}
          onSubmit={guardarLote}
          pie={<PieModal onCancelar={() => setLote(null)} />}
        >
          <CampoFormulario etiqueta="Propiedad" requerido>
            <Selector
              value={lote.propiedadId}
              disabled={lote.id != null || lote.esSublote}
              onChange={(v) => setLote({ ...lote, propiedadId: v })}
              opciones={p.visibles.map((q) => ({ id: q.id, label: q.nombre }))}
            />
          </CampoFormulario>
          <div className="grid gap-4">
            <CampoFormulario
              etiqueta="Código del lote"
              requerido
              ayuda="El que ya usan en campo (ej: LT-21). Es su identificador y no se repite en la propiedad."
            >
              <input
                type="text"
                value={lote.codigo}
                maxLength={30}
                onChange={(e) => setLote({ ...lote, codigo: e.target.value.toUpperCase() })}
                className="campo uppercase"
                placeholder="Ej: LT-21"
                autoFocus
              />
            </CampoFormulario>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Uso">
              <Selector
                value={lote.usoId}
                onChange={(v) => setLote({ ...lote, usoId: v })}
                placeholder="Sin indicar"
                opciones={p.valores('uso_lote').map((l) => ({ id: l.id, label: l.nombre }))}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Superficie (ha)">
              <input
                type="number"
                min="0"
                step="any"
                value={lote.superficieHa}
                onChange={(e) => setLote({ ...lote, superficieHa: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
          </div>
          {lote.id != null && estaDividido(p.e.lotes, lote.id) ? (
            <p className="rounded-2xl bg-gray-light/70 p-4 text-[11px] text-body-color dark:bg-white/5 dark:text-body-color-dark">
              Este lote está dividido en sublotes: el cultivo de cada campaña se asigna a cada sublote.
            </p>
          ) : (
            <div className="space-y-3 rounded-2xl bg-gray-light/70 p-4 dark:bg-white/5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
                Campaña y cultivo (opcional)
              </p>
              {p.e.campanas.some((c) => c.estado === 'abierta') ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <CampoFormulario etiqueta="Campaña">
                      <Selector
                        value={lote.campanaId}
                        onChange={(v) => setLote({ ...lote, campanaId: v })}
                        placeholder="Sin campaña"
                        opciones={p.e.campanas
                          .filter((c) => c.estado === 'abierta')
                          .map((c) => ({ id: c.id, label: c.nombre }))}
                      />
                    </CampoFormulario>
                    <CampoFormulario etiqueta="Cultivo / actividad" ayuda="Se administra en Configuración.">
                      <Selector
                        value={lote.cultivoId}
                        disabled={!lote.campanaId}
                        onChange={(v) => setLote({ ...lote, cultivoId: v })}
                        placeholder="Sin definir"
                        opciones={p.valores('cultivo').map((l) => ({ id: l.id, label: l.nombre }))}
                      />
                    </CampoFormulario>
                  </div>
                </>
              ) : (
                <p className="text-[11px] text-body-color dark:text-body-color-dark">
                  No hay una campaña abierta. Créala en Gestión → Propiedades → Campañas para asignar cultivos.
                </p>
              )}
            </div>
          )}
          {lote.id != null && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
              <input
                type="checkbox"
                checked={lote.activo}
                onChange={(e) => setLote({ ...lote, activo: e.target.checked })}
                className="h-4 w-4 accent-[#06402B]"
              />{' '}
              Lote activo
            </label>
          )}
        </ModalBase>
      )}

      {dividir &&
        (() => {
          const madre = p.e.lotes.find((l) => l.id === dividir.loteId);
          if (!madre) return null;
          const asignado = p.e.lotes.filter((l) => l.padreId === madre.id).reduce((s, l) => s + l.superficieHa, 0);
          const libre = r2(madre.superficieHa - asignado);
          const suma = r2(dividir.partes.reduce((s, q) => s + (Number(q.sup) || 0), 0));
          const pasa = suma > libre + 0.005;
          const setParte = (i: number, c: Partial<ParteNueva>) =>
            setDividir({ ...dividir, partes: dividir.partes.map((q, k) => (k === i ? { ...q, ...c } : q)) });
          const enviar = async (ev: React.FormEvent) => {
            ev.preventDefault();
            if (pasa)
              return toast.warning(
                'Superficie de más',
                `Los sublotes suman ${cant(suma)} ha y solo quedan ${cant(libre)} ha por repartir`,
              );
            const r = await p.a.dividirLote({
              loteId: madre.id,
              partes: dividir.partes.map((q) => ({ codigo: q.codigo, superficieHa: Number(q.sup) })),
            });
            if (!r.ok) return toast.error('No se pudo dividir', r.error);
            toast.success(
              'Lote dividido',
              `${madre.codigo} ahora tiene ${plural(dividir.partes.length + p.e.lotes.filter((l) => l.padreId === madre.id).length, 'sublote', 'sublotes')}`,
            );
            setDividir(null);
          };
          return (
            <ModalBase
              isOpen
              titulo={`Dividir ${madre.codigo}`}
              subtitulo={`${cant(madre.superficieHa)} ha${asignado > 0 ? ` · ya repartidas ${cant(asignado)} ha` : ''}`}
              icono={VscSplitHorizontal}
              onClose={() => setDividir(null)}
              onSubmit={enviar}
              pie={<PieModal onCancelar={() => setDividir(null)} texto="Dividir" />}
            >
              <CampoFormulario
                etiqueta="Dividir en"
                ayuda="El sistema propone los códigos y reparte la superficie en partes iguales; puedes cambiarlos."
              >
                <SegmentedSwitch<string>
                  value={String(dividir.partes.length)}
                  onChange={(v) => setDividir({ ...dividir, partes: armarPartes(madre, Number(v)) })}
                  options={[2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `${n} partes` }))}
                />
              </CampoFormulario>
              <div className="space-y-2">
                {dividir.partes.map((q, i) => (
                  <div key={i} className="grid grid-cols-[1fr_7rem_auto] items-end gap-2">
                    <CampoFormulario etiqueta={i === 0 ? 'Código' : ''}>
                      <input
                        type="text"
                        value={q.codigo}
                        maxLength={30}
                        onChange={(e) => setParte(i, { codigo: e.target.value.toUpperCase() })}
                        className="campo uppercase"
                        aria-label={`Código del sublote ${i + 1}`}
                      />
                    </CampoFormulario>
                    <CampoFormulario etiqueta={i === 0 ? 'Superficie (ha)' : ''}>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={q.sup}
                        onChange={(e) => setParte(i, { sup: e.target.value })}
                        className="campo"
                        aria-label={`Superficie del sublote ${i + 1}`}
                      />
                    </CampoFormulario>
                    <BotonIcono
                      type="button"
                      disabled={dividir.partes.length <= 1}
                      onClick={() => setDividir({ ...dividir, partes: dividir.partes.filter((_, k) => k !== i) })}
                      etiqueta="Quitar sublote"
                      tamano="lg"
                      className="mb-1"
                    >
                      <VscClose className="h-4 w-4" />
                    </BotonIcono>
                  </div>
                ))}
                {dividir.partes.length < 10 && (
                  <Boton
                    type="button"
                    variante="soft"
                    tamano="sm"
                    onClick={() =>
                      setDividir({
                        ...dividir,
                        partes: [
                          ...dividir.partes,
                          ...armarPartes(madre, dividir.partes.length + 1)
                            .slice(dividir.partes.length)
                            .map((q) => ({ ...q, sup: '' })),
                        ],
                      })
                    }
                  >
                    <VscAdd className="h-3.5 w-3.5" /> Agregar sublote
                  </Boton>
                )}
              </div>
              <div
                className={`flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold ${pasa ? 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400' : 'bg-primary/5 text-primary dark:bg-white/5 dark:text-white'}`}
              >
                <span>
                  Repartido: {cant(suma)} de {cant(libre)} ha
                </span>
                <span className="font-normal">
                  {pasa
                    ? `Sobran ${cant(r2(suma - libre))} ha`
                    : suma < libre - 0.005
                      ? `Sin repartir: ${cant(r2(libre - suma))} ha`
                      : 'Completo'}
                </span>
              </div>
            </ModalBase>
          );
        })()}

      {det && (
        <ModalBase
          isOpen
          titulo={det.codigo}
          subtitulo={`${det.padreId != null ? `Sublote de ${p.e.lotes.find((m) => m.id === det.padreId)?.codigo ?? ''} · ` : ''}${p.propiedad(det.propiedadId)} · ${cant(det.superficieHa)} ha · ${p.lista(det.usoId)}`}
          icono={VscSymbolField}
          ancho="lg"
          onClose={() => setDetalle(null)}
          pie={
            <Boton type="button" onClick={() => setDetalle(null)} variante="secondary">
              Cerrar
            </Boton>
          }
        >
          {p.puede.costos && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Dato etiqueta="Insumos">{bs(gastoLote(p, det.id).insumos)}</Dato>
              <Dato etiqueta="Combustible">{bs(gastoLote(p, det.id).combustible)}</Dato>
              <Dato etiqueta="Total">{bs(gastoLote(p, det.id).total)}</Dato>
            </div>
          )}
          {estaDividido(p.e.lotes, det.id) && (
            <div>
              <h3 className="mb-1.5 text-xs font-bold text-black dark:text-white">Sublotes</h3>
              <div className="tabla-modal">
                <TablaDatos
                  compacta
                  sinMarco
                  filas={ordenarLotes(p.e.lotes.filter((h) => h.padreId === det.id))}
                  clave={(h) => h.id}
                  porPagina={1000}
                  nombre="sublotes"
                  columnas={[
                    { titulo: 'Sublote', render: (h) => <b>{h.codigo}</b> },
                    { titulo: 'Superficie', derecha: true, render: (h) => `${cant(h.superficieHa)} ha` },
                    { titulo: 'Cultivo', render: (h) => cultivoActual(h) ?? 'Sin cultivo' },
                    ...(p.puede.costos
                      ? [{ titulo: 'Gasto', derecha: true, render: (h: Lote) => bs(gastoLote(p, h.id).total) }]
                      : []),
                  ]}
                />
              </div>
            </div>
          )}
          <div>
            <h3 className="mb-1.5 text-xs font-bold text-black dark:text-white">Campañas</h3>
            <div className="tabla-modal">
              <TablaDatos
                compacta
                sinMarco
                filas={p.e.lotesCampana.filter((x) => x.loteId === det.id)}
                clave={(x) => x.id}
                porPagina={1000}
                nombre="campañas"
                vacio="Sin campañas todavía."
                columnas={[
                  { titulo: 'Campaña', render: (x) => <b>{p.e.campanas.find((c) => c.id === x.campanaId)?.nombre}</b> },
                  { titulo: 'Cultivo', render: (x) => p.lista(x.cultivoId) },
                  { titulo: 'Cosecha', render: (x) => (x.cosecha ? fechaCorta(x.cosecha) : '—') },
                ]}
              />
            </div>
          </div>
          <div>
            <h3 className="mb-1.5 text-xs font-bold text-black dark:text-white">Insumos entregados</h3>
            <div className="tabla-modal">
              <TablaDatos
                compacta
                sinMarco
                filas={p.e.salidas.filter((s) => s.estado === 'emitida' && s.loteId === det.id)}
                clave={(s) => s.id}
                porPagina={1000}
                nombre="entregas"
                vacio="Sin entregas todavía."
                columnas={[
                  { titulo: 'Salida', render: (s) => <b>{s.numero}</b> },
                  { titulo: 'Fecha', render: (s) => fechaCorta(s.fecha) },
                  { titulo: 'Labor', ocultarMovil: true, render: (s) => s.labor || '—' },
                  {
                    titulo: 'Insumos',
                    render: (s) =>
                      s.items
                        .map(
                          (l) => `${p.e.items.find((i) => i.id === l.itemId)?.nombre} ${cant(l.cantidad - l.devuelto)}`,
                        )
                        .join(', '),
                  },
                ]}
              />
            </div>
          </div>
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default LotesPage;
