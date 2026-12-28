import { MODO_DEMO } from '../../config/env';
import React, { useEffect, useMemo, useState } from 'react';
import { VscAdd, VscChecklist, VscDiff, VscEdit, VscWarning } from 'react-icons/vsc';
import {
  PaginaProp,
  Selector,
  PieModal,
  CampoNota,
  itemAdmitidoEnDeposito,
} from '../../components/propiedades/comunes';
import { ModalIncidente } from '../../components/propiedades/modales/ModalIncidente';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Insignia } from '../../components/ui/Insignia';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { cant, fechaCorta } from '../../components/propiedades/dominio/format';
import { hoyISO } from '../../utils/fecha';
import type { Ajuste, Conteo, IncidenteItem, TipoIncidente } from '../../components/propiedades/types';
import { Boton, BotonNuevo } from '../../components/ui/Boton';

type Vista = 'conteos' | 'ajustes' | 'incidentes';
const TIPO_INCIDENTE: Record<TipoIncidente, string> = { dano: 'Daño', perdida: 'Pérdida', robo: 'Robo' };

export const AjustesPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [vista, setVista] = useState<Vista>('conteos');
  const [abrirDep, setAbrirDep] = useState<string | null>(null);
  const [incidenteAbierto, setIncidenteAbierto] = useState(false);
  const [conteoId, setConteoId] = useState<number | null>(null);
  const [form, setForm] = useState<{
    depositoId: string;
    itemId: string;
    signo: '+' | '-';
    cantidad: string;
    motivoId: string;
    nota: string;
  } | null>(null);
  useEffect(() => {
    document.title = 'Control de stock | Propiedades';
  }, []);

  const idsDep = new Set(p.depositosAlcance.map((d) => d.id));
  const conteos = useMemo(
    () => p.e.conteos.filter((c) => idsDep.has(c.depositoId)).sort((a, b) => b.id - a.id),
    [p.e.conteos, p.idsActivos],
  );
  const ajustes = useMemo(
    () =>
      p.e.ajustes.filter((a) => idsDep.has(a.depositoId)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    [p.e.ajustes, p.idsActivos],
  );
  const incidentes = useMemo(
    () =>
      p.e.incidentes
        .filter((x) => idsDep.has(x.depositoId))
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    [p.e.incidentes, p.idsActivos],
  );
  const conteo = conteoId != null ? p.e.conteos.find((c) => c.id === conteoId) : null;
  const dep = (id: number) => p.e.depositos.find((d) => d.id === id)?.nombre ?? '—';
  const item = (id: number) => p.e.items.find((i) => i.id === id);

  const mes = hoyISO().slice(0, 7);
  const delMes = (n: number) => (n ? `${n} este mes` : undefined);
  const abiertos = conteos.filter((c) => c.estado === 'abierta').length;

  const colConteos: Columna<Conteo>[] = [
    { titulo: 'Fecha', render: (c) => fechaCorta(c.fecha) },
    {
      titulo: 'Depósito',
      render: (c) => <span className="font-bold text-primary dark:text-white">{dep(c.depositoId)}</span>,
    },
    { titulo: 'Ítems', derecha: true, render: (c) => c.lineas.length },
    {
      titulo: 'Diferencias',
      derecha: true,
      render: (c) => c.lineas.filter((l) => l.contado != null && l.contado !== l.sistema).length,
    },
    {
      titulo: 'Estado',
      render: (c) => (
        <Insignia tono={c.estado === 'abierta' ? 'aviso' : 'ok'}>
          {c.estado === 'abierta' ? 'Abierto' : 'Cerrado'}
        </Insignia>
      ),
    },
    {
      titulo: 'Acciones',
      derecha: true,
      render: (c) => (
        <Boton type="button" onClick={() => setConteoId(c.id)} variante="soft" tamano="sm">
          {c.estado === 'abierta' ? (
            <>
              <VscEdit className="h-3.5 w-3.5" /> Continuar
            </>
          ) : (
            'Ver'
          )}
        </Boton>
      ),
    },
  ];
  const colAjustes: Columna<Ajuste>[] = [
    { titulo: 'Fecha', render: (a) => fechaCorta(a.fecha) },
    { titulo: 'Depósito', render: (a) => dep(a.depositoId) },
    { titulo: 'Ítem', render: (a) => <span className="font-bold">{item(a.itemId)?.nombre}</span> },
    {
      titulo: 'Ajuste',
      derecha: true,
      render: (a) => (
        <span
          className={`font-bold ${a.cantidad < 0 ? 'text-red-600 dark:text-red-400' : 'text-primary dark:text-white'}`}
        >
          {a.cantidad > 0 ? '+' : ''}
          {cant(a.cantidad)}
        </span>
      ),
    },
    { titulo: 'Motivo', render: (a) => p.lista(a.motivoId) },
    { titulo: 'Nota', render: (a) => a.nota || '—' },
    {
      titulo: 'Origen',
      render: (a) => (a.conteoId ? <Insignia tono="info">Conteo</Insignia> : <Insignia>Manual</Insignia>),
    },
  ];

  const colIncidentes: Columna<IncidenteItem>[] = [
    { titulo: 'Fecha', render: (x) => fechaCorta(x.fecha) },
    { titulo: 'Herramienta', render: (x) => <span className="font-bold">{item(x.itemId)?.nombre}</span> },
    {
      titulo: 'Tipo',
      render: (x) => <Insignia tono={x.tipo === 'dano' ? 'aviso' : 'error'}>{TIPO_INCIDENTE[x.tipo]}</Insignia>,
    },
    { titulo: 'Depósito', render: (x) => dep(x.depositoId) },
    { titulo: 'Cant.', derecha: true, render: (x) => cant(x.cantidad) },
    ...(p.puede.costos
      ? [{ titulo: 'Costo (Bs)', derecha: true, render: (x: IncidenteItem) => (x.costo ? cant(x.costo) : '—') }]
      : []),
    { titulo: 'Descripción', render: (x) => x.descripcion },
  ];

  const [borrador, setBorrador] = useState<Record<number, string>>({});
  const guardarLinea = async (id: number, itemId: number) => {
    const texto = borrador[itemId];
    if (texto === undefined) return;
    setBorrador((b) => {
      const { [itemId]: _quitar, ...resto } = b;
      return resto;
    });
    const r = await p.a.anotarConteo(id, itemId, texto === '' ? null : Number(texto));
    if (!r.ok) toast.error('No se pudo anotar', r.error);
  };

  const guardarAjuste = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    if (!form.depositoId || !form.itemId || !form.motivoId)
      return toast.warning('Faltan datos', 'Elige el depósito, el ítem y el motivo');
    const n = Number(form.cantidad);
    if (!(n > 0)) return toast.warning('Falta la cantidad', 'Indica cuánto se ajusta');
    const r = await p.a.registrarAjuste({
      depositoId: Number(form.depositoId),
      itemId: Number(form.itemId),
      fecha: hoyISO(),
      cantidad: form.signo === '-' ? -n : n,
      motivoId: Number(form.motivoId),
      nota: form.nota.trim(),
    });
    if (!r.ok) return toast.error('No se pudo ajustar', r.error);
    toast.success('Ajuste registrado');
    setForm(null);
  };

  return (
    <PaginaProp
      titulo="Control de stock"
      descripcion="Cuenta lo que hay, corrige las diferencias y registra daños o pérdidas de herramientas."
      icono={VscChecklist}
      acciones={
        p.puede.stock &&
        (vista === 'conteos' ? (
          <Boton type="button" onClick={() => setAbrirDep('')}>
            <VscAdd className="h-4 w-4" /> Abrir conteo
          </Boton>
        ) : vista === 'incidentes' ? (
          <BotonNuevo onClick={() => setIncidenteAbierto(true)}>Nuevo incidente</BotonNuevo>
        ) : (
          <BotonNuevo
            onClick={() => setForm({ depositoId: '', itemId: '', signo: '-', cantidad: '', motivoId: '', nota: '' })}
          >
            Nuevo ajuste
          </BotonNuevo>
        ))
      }
    >
      <TarjetasFiltro<Vista>
        etiqueta="Elegir qué ver"
        valor={vista}
        onChange={setVista}
        opciones={[
          {
            valor: 'conteos',
            titulo: 'Conteos',
            icono: VscChecklist,
            tono: 'info',
            cuenta: conteos.length,
            detalle: abiertos ? `${abiertos} abierto${abiertos === 1 ? '' : 's'}` : undefined,
          },
          {
            valor: 'ajustes',
            titulo: 'Ajustes de stock',
            icono: VscDiff,
            tono: 'aviso',
            cuenta: ajustes.length,
            detalle: delMes(ajustes.filter((a) => a.fecha.startsWith(mes)).length),
          },
          {
            valor: 'incidentes',
            titulo: 'Incidentes de herramientas',
            icono: VscWarning,
            tono: 'peligro',
            cuenta: incidentes.length,
            detalle: delMes(incidentes.filter((x) => x.fecha.startsWith(mes)).length),
          },
        ]}
      />
      {vista === 'conteos' ? (
        <TablaDatos
          filas={conteos}
          columnas={colConteos}
          colorFila={(c) => (c.estado === 'abierta' ? 'aviso' : 'ok')}
          clave={(c) => c.id}
          nombre="conteos"
          vacio="Todavía no hay conteos."
        />
      ) : vista === 'incidentes' ? (
        <TablaDatos
          filas={incidentes}
          columnas={colIncidentes}
          colorFila={(x) => (x.tipo === 'dano' ? 'aviso' : 'peligro')}
          clave={(x) => x.id}
          busqueda={(x) => `${item(x.itemId)?.nombre ?? ''} ${x.descripcion}`}
          placeholder="Buscar incidente..."
          nombre="incidentes"
          vacio="Todavía no hay incidentes de herramientas."
        />
      ) : (
        <TablaDatos
          filas={ajustes}
          columnas={colAjustes}
          colorFila={(a) => (a.cantidad < 0 ? 'peligro' : 'ok')}
          clave={(a) => a.id}
          busqueda={(a) => `${item(a.itemId)?.nombre ?? ''} ${dep(a.depositoId)} ${p.lista(a.motivoId)}`}
          placeholder="Buscar ajuste..."
          nombre="ajustes"
          vacio="Todavía no hay ajustes."
        />
      )}

      {abrirDep != null && (
        <ModalBase
          isOpen
          titulo="Abrir conteo"
          subtitulo="Solo puede haber un conteo abierto por depósito"
          icono={VscChecklist}
          onClose={() => setAbrirDep(null)}
          onSubmit={async (ev) => {
            ev.preventDefault();
            if (!abrirDep) return toast.warning('Falta el depósito', 'Elige qué depósito vas a contar');
            const r = await p.a.abrirConteo(Number(abrirDep));
            if (!r.ok) return toast.error('No se pudo abrir', r.error);
            setAbrirDep(null);
            setConteoId(r.id ?? null);
          }}
          pie={<PieModal onCancelar={() => setAbrirDep(null)} texto="Abrir conteo" />}
        >
          <CampoFormulario etiqueta="Depósito a contar" requerido>
            <Selector
              value={abrirDep}
              onChange={setAbrirDep}
              opciones={p.depositosAlcance.filter((d) => d.activo).map((d) => ({ id: d.id, label: d.nombre }))}
            />
          </CampoFormulario>
        </ModalBase>
      )}

      {conteo && (
        <ModalBase
          isOpen
          titulo={`Conteo de ${dep(conteo.depositoId)}`}
          subtitulo={`${fechaCorta(conteo.fecha)} · ${conteo.estado === 'abierta' ? 'Anota lo que cuentas de cada ítem' : 'Cerrado'}`}
          icono={VscChecklist}
          ancho="lg"
          onClose={() => setConteoId(null)}
          pie={
            <>
              <Boton type="button" onClick={() => setConteoId(null)} variante="secondary">
                Cerrar
              </Boton>
              {conteo.estado === 'abierta' && p.puede.stock && (
                <Boton
                  type="button"
                  onClick={async () => {
                    for (const itemId of Object.keys(borrador).map(Number)) await guardarLinea(conteo.id, itemId);
                    const r = await p.a.cerrarConteo(conteo.id);
                    if (!r.ok) return toast.warning('No se puede cerrar', r.error);
                    toast.success('Conteo cerrado', 'Las diferencias quedaron como ajustes');
                  }}
                >
                  Cerrar conteo y ajustar
                </Boton>
              )}
            </>
          }
        >
          <div className="tabla-modal">
            <TablaDatos
              compacta
              sinMarco
              filas={conteo.lineas}
              clave={(l) => l.itemId}
              porPagina={1000}
              nombre="ítems"
              colorFila={(l) =>
                l.contado == null || l.contado === l.sistema ? 'neutro' : l.contado < l.sistema ? 'peligro' : 'ok'
              }
              columnas={[
                { titulo: 'Ítem', render: (l) => <b>{item(l.itemId)?.nombre}</b> },
                { titulo: 'En el sistema', derecha: true, render: (l) => cant(l.sistema) },
                {
                  titulo: 'Contado',
                  derecha: true,
                  render: (l) =>
                    conteo.estado === 'abierta' ? (
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={borrador[l.itemId] ?? l.contado ?? ''}
                        onChange={(e) =>
                          MODO_DEMO
                            ? void p.a.anotarConteo(
                                conteo.id,
                                l.itemId,
                                e.target.value === '' ? null : Number(e.target.value),
                              )
                            : setBorrador({ ...borrador, [l.itemId]: e.target.value })
                        }
                        onBlur={() => void guardarLinea(conteo.id, l.itemId)}
                        className="campo campo-sm ml-auto w-24 text-right"
                        aria-label={`Contado de ${item(l.itemId)?.nombre}`}
                      />
                    ) : (
                      cant(l.contado)
                    ),
                },
                {
                  titulo: 'Diferencia',
                  derecha: true,
                  render: (l) => {
                    const dif = l.contado == null ? null : l.contado - l.sistema;
                    return (
                      <span
                        className={`font-bold ${dif ? (dif < 0 ? 'text-red-600 dark:text-red-400' : 'text-primary dark:text-white') : ''}`}
                      >
                        {dif == null ? '—' : dif > 0 ? `+${cant(dif)}` : cant(dif)}
                      </span>
                    );
                  },
                },
              ]}
            />
          </div>
        </ModalBase>
      )}

      {incidenteAbierto && <ModalIncidente onClose={() => setIncidenteAbierto(false)} />}
      {form && (
        <ModalBase
          isOpen
          titulo="Nuevo ajuste"
          subtitulo="Corrige el stock de un ítem sin pasar por un conteo"
          icono={VscChecklist}
          onClose={() => setForm(null)}
          onSubmit={guardarAjuste}
          pie={<PieModal onCancelar={() => setForm(null)} texto="Registrar ajuste" />}
        >
          <CampoFormulario etiqueta="Depósito" requerido>
            <Selector
              value={form.depositoId}
              onChange={(v) => setForm({ ...form, depositoId: v, itemId: '' })}
              opciones={p.depositosAlcance.filter((d) => d.activo).map((d) => ({ id: d.id, label: d.nombre }))}
            />
          </CampoFormulario>
          <CampoFormulario
            etiqueta="Ítem"
            requerido
            ayuda={
              form.depositoId && form.itemId
                ? `Stock actual: ${cant(p.stockDe(Number(form.depositoId), Number(form.itemId)))}`
                : undefined
            }
          >
            <Selector
              value={form.itemId}
              onChange={(v) => setForm({ ...form, itemId: v })}
              disabled={!form.depositoId}
              placeholder={form.depositoId ? 'Elige el ítem' : 'Primero elige el depósito'}
              opciones={p.e.items
                .filter((i) => {
                  if (!i.activo || !form.depositoId) return false;
                  return form.signo === '-'
                    ? p.stockDe(Number(form.depositoId), i.id) > 0
                    : itemAdmitidoEnDeposito(
                        p.e,
                        i,
                        p.e.depositos.find((d) => d.id === Number(form.depositoId)),
                      );
                })
                .map((i) => ({ id: i.id, label: i.nombre }))}
            />
          </CampoFormulario>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Tipo de ajuste">
              <SegmentedSwitch<'+' | '-'>
                value={form.signo}
                onChange={(v) => setForm({ ...form, signo: v, itemId: '' })}
                options={[
                  { value: '-', label: 'Resta' },
                  { value: '+', label: 'Suma' },
                ]}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Cantidad" requerido>
              <input
                type="number"
                min="0"
                step="any"
                value={form.cantidad}
                onChange={(e) => setForm({ ...form, cantidad: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
          </div>
          <CampoFormulario etiqueta="Motivo" requerido>
            <Selector
              value={form.motivoId}
              onChange={(v) => setForm({ ...form, motivoId: v })}
              opciones={p.valores('motivo_ajuste').map((l) => ({ id: l.id, label: l.nombre }))}
            />
          </CampoFormulario>
          <CampoNota
            value={form.nota}
            onChange={(v) => setForm({ ...form, nota: v })}
            placeholder="Qué pasó: dónde se rompió, quién lo vio..."
          />
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default AjustesPage;
