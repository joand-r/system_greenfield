import React, { useMemo, useState } from 'react';
import { VscBook, VscHistory, VscWarning } from 'react-icons/vsc';
import { Selector } from '../comunes';
import { ModalIncidente } from './ModalIncidente';
import { ModalBase } from '../../ui/ModalBase';
import { Boton } from '../../ui/Boton';
import { Insignia } from '../../ui/Insignia';
import { EstadoPill, TablaDatos, type Columna, type TonoFila } from '../../ui/TablaDatos';
import { TarjetasFiltro } from '../../ui/TarjetasFiltro';
import { usePropiedades } from '../../../services/propiedades/usePropiedades';
import { bs, cant, fechaCorta } from '../dominio/format';
import {
  kardexDeItem,
  usoDeItem,
  TEXTO_INCIDENTE,
  TEXTO_KARDEX,
  TONO_KARDEX,
  type FilaKardex,
  type FilaUso,
} from '../dominio/kardex';
import type { IncidenteItem } from '../types';

type Vista = 'kardex' | 'uso' | 'incidencias';

const TEXTO_USO: Record<FilaUso['estado'], string> = {
  entregada: 'Entregada',
  en_uso: 'En uso',
  devuelta: 'Devuelta',
  anulada: 'Anulada',
  carga: 'Carga',
};
const TONO_USO: Record<FilaUso['estado'], TonoFila> = {
  entregada: 'ok',
  en_uso: 'aviso',
  devuelta: 'info',
  anulada: 'neutro',
  carga: 'ok',
};

export const ModalKardexItem: React.FC<{ itemId: number; onClose: () => void }> = ({ itemId, onClose }) => {
  const p = usePropiedades();
  const [vista, setVista] = useState<Vista>('kardex');
  const [depId, setDepId] = useState('');
  const [incidenteAbierto, setIncidenteAbierto] = useState(false);
  const item = p.e.items.find((i) => i.id === itemId);
  const esHerramienta = item?.clase === 'herramienta';
  const dep = (id: number) => p.e.depositos.find((d) => d.id === id)?.nombre ?? '—';

  const kardex = useMemo(
    () => kardexDeItem(p, itemId, depId ? Number(depId) : null),
    [p.e, p.depositosVisibles, itemId, depId],
  );
  const uso = useMemo(
    () => usoDeItem(p, itemId).filter((x) => !depId || x.depositoId === Number(depId)),
    [p.e, p.depositosVisibles, itemId, depId],
  );
  const incidencias = useMemo(
    () =>
      p.e.incidentes
        .filter(
          (x) =>
            x.itemId === itemId &&
            p.depositosVisibles.some((d) => d.id === x.depositoId) &&
            (!depId || x.depositoId === Number(depId)),
        )
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    [p.e.incidentes, p.depositosVisibles, itemId, depId],
  );
  if (!item) return null;
  const unidad = p.lista(item.unidadId).toLowerCase();
  const mostrar = [...kardex.filas].reverse();
  const sinDevolver = uso.filter((x) => x.estado === 'en_uso').reduce((t, x) => t + x.cantidad - x.devuelto, 0);
  const usado =
    kardex.filas.filter((f) => f.tipo === 'salida' || f.tipo === 'carga').reduce((t, f) => t + f.sale, 0) -
    kardex.filas.filter((f) => f.tipo === 'devolucion').reduce((t, f) => t + f.entra, 0);
  const afectadas = incidencias.reduce((t, x) => t + x.cantidad, 0);

  const colKardex: Columna<FilaKardex>[] = [
    { titulo: 'Fecha', render: (f) => fechaCorta(f.fecha) },
    { titulo: 'Movimiento', render: (f) => <EstadoPill tono={TONO_KARDEX[f.tipo]}>{TEXTO_KARDEX[f.tipo]}</EstadoPill> },
    { titulo: 'Documento', render: (f) => f.documento },
    ...(!depId ? [{ titulo: 'Depósito', render: (f: FilaKardex) => dep(f.depositoId) }] : []),
    {
      titulo: 'Cantidad',
      derecha: true,
      render: (f) =>
        f.entra ? (
          <span className="font-bold text-emerald-600 dark:text-emerald-400">+{cant(f.entra)}</span>
        ) : (
          <span className="font-bold text-red-600 dark:text-red-400">−{cant(f.sale)}</span>
        ),
    },
    {
      titulo: 'Saldo',
      derecha: true,
      render: (f) => <span className="font-bold text-primary dark:text-white">{cant(f.saldo)}</span>,
    },
    ...(p.puede.costos
      ? [
          {
            titulo: 'Costo unit. (Bs)',
            derecha: true,
            ocultarMovil: true,
            render: (f: FilaKardex) => (f.costoUnit ? bs(f.costoUnit) : ''),
          },
        ]
      : []),
    { titulo: 'Detalle', render: (f) => f.detalle || '—' },
  ];

  const colUso: Columna<FilaUso>[] = [
    { titulo: 'Fecha', render: (f) => fechaCorta(f.fecha) },
    { titulo: 'Tipo', render: (f) => (f.tipo === 'carga' ? 'Carga de combustible' : 'Salida') },
    { titulo: 'Documento', render: (f) => f.documento },
    { titulo: 'Usó', render: (f) => <span className="font-bold">{f.quien}</span> },
    { titulo: 'Para', render: (f) => f.para },
    ...(!depId ? [{ titulo: 'Depósito', render: (f: FilaUso) => dep(f.depositoId) }] : []),
    { titulo: 'Cantidad', derecha: true, render: (f) => cant(f.cantidad) },
    ...(esHerramienta ? [{ titulo: 'Devuelto', derecha: true, render: (f: FilaUso) => cant(f.devuelto) }] : []),
    { titulo: 'Estado', render: (f) => <EstadoPill tono={TONO_USO[f.estado]}>{TEXTO_USO[f.estado]}</EstadoPill> },
  ];

  const colIncidencias: Columna<IncidenteItem>[] = [
    { titulo: 'Fecha', render: (x) => fechaCorta(x.fecha) },
    {
      titulo: 'Tipo',
      render: (x) => <Insignia tono={x.tipo === 'dano' ? 'aviso' : 'error'}>{TEXTO_INCIDENTE[x.tipo]}</Insignia>,
    },
    ...(!depId ? [{ titulo: 'Depósito', render: (x: IncidenteItem) => dep(x.depositoId) }] : []),
    { titulo: 'Cant.', derecha: true, render: (x) => cant(x.cantidad) },
    ...(p.puede.costos
      ? [{ titulo: 'Costo (Bs)', derecha: true, render: (x: IncidenteItem) => (x.costo ? bs(x.costo) : '—') }]
      : []),
    { titulo: 'Descripción', render: (x) => x.descripcion || '—' },
  ];

  return (
    <>
      <ModalBase
        isOpen
        titulo={`Kardex · ${item.nombre}`}
        subtitulo={`${item.codigo} · ${esHerramienta ? 'Herramienta' : 'Consumible'}`}
        icono={VscBook}
        ancho="xl"
        onClose={onClose}
        pie={
          <Boton type="button" variante="secondary" onClick={onClose}>
            Cerrar
          </Boton>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Selector
            value={depId}
            onChange={setDepId}
            placeholder="Todos los depósitos"
            opciones={p.depositosVisibles
              .filter((d) => kardex.depositosConMovimiento.includes(d.id) || String(d.id) === depId)
              .map((d) => ({ id: d.id, label: d.nombre }))}
            className="campo-sm w-full sm:w-auto"
          />
          {esHerramienta && p.puede.stock && item.activo && (
            <Boton
              type="button"
              variante="danger"
              tamano="sm"
              icono={VscWarning}
              anchoCompleto
              className="sm:w-auto"
              onClick={() => setIncidenteAbierto(true)}
            >
              Registrar incidente
            </Boton>
          )}
        </div>

        <TarjetasFiltro<Vista>
          etiqueta="Elegir qué ver"
          valor={vista}
          onChange={setVista}
          sinBarra
          columnasMovil={1}
          opciones={[
            {
              valor: 'kardex',
              titulo:
                kardex.saldo <= 0
                  ? 'Stock actual · sin stock'
                  : !depId && item.stockMinimo > 0 && kardex.saldo < item.stockMinimo
                    ? 'Stock actual · bajo el mínimo'
                    : 'Stock actual',
              icono: VscBook,
              tono: 'info',
              cuenta: kardex.filas.length,
              valorTexto: `${cant(kardex.saldo)} ${unidad}`,
              detalle: `Kardex · ${kardex.filas.length} movimiento${kardex.filas.length === 1 ? '' : 's'}`,
            },
            {
              valor: 'uso',
              titulo: 'Bitácora de uso',
              icono: VscHistory,
              tono: 'violeta',
              cuenta: uso.length,
              valorTexto: `${uso.length} uso${uso.length === 1 ? '' : 's'}`,
              detalle: esHerramienta
                ? sinDevolver
                  ? `${cant(sinDevolver)} sin devolver`
                  : 'Todo devuelto'
                : `${cant(usado)} ${unidad} usados`,
            },
            ...(esHerramienta
              ? [
                  {
                    valor: 'incidencias' as const,
                    titulo: 'Incidencias',
                    icono: VscWarning,
                    tono: 'peligro' as const,
                    cuenta: incidencias.length,
                    valorTexto: `${incidencias.length}`,
                    detalle: afectadas
                      ? `${cant(afectadas)} unidad${afectadas === 1 ? '' : 'es'} afectada${afectadas === 1 ? '' : 's'}`
                      : undefined,
                  },
                ]
              : []),
          ]}
        />

        <div className="tabla-modal">
          {vista === 'kardex' ? (
            <TablaDatos
              compacta
              sinMarco
              filas={mostrar}
              columnas={colKardex}
              clave={(f) => f.clave}
              colorFila={(f) => TONO_KARDEX[f.tipo]}
              nombre="movimientos"
              porPagina={10}
              vacio="Este ítem todavía no tiene movimientos."
            />
          ) : vista === 'uso' ? (
            <TablaDatos
              compacta
              sinMarco
              filas={uso}
              columnas={colUso}
              clave={(f) => f.clave}
              colorFila={(f) => TONO_USO[f.estado]}
              nombre="usos"
              porPagina={10}
              vacio="Este ítem todavía no se ha usado."
            />
          ) : (
            <TablaDatos
              compacta
              sinMarco
              filas={incidencias}
              columnas={colIncidencias}
              clave={(x) => x.id}
              colorFila={(x) => (x.tipo === 'dano' ? 'aviso' : 'peligro')}
              nombre="incidencias"
              porPagina={10}
              vacio="Sin incidencias."
            />
          )}
        </div>
      </ModalBase>
      {incidenteAbierto && <ModalIncidente itemId={itemId} onClose={() => setIncidenteAbierto(false)} />}
    </>
  );
};
