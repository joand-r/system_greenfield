import React, { useState } from 'react';
import { VscArrowRight, VscChevronDown, VscChevronRight } from 'react-icons/vsc';
import type { HistorialItem } from './HistorialTimeline';
import { TablaDatos } from '../ui/TablaDatos';
import { Boton } from '../ui/Boton';

const FechaDosLineas: React.FC<{ valor?: string | Date | null }> = ({ valor }) => {
  const d = valor ? new Date(valor) : null;
  if (!d || Number.isNaN(d.getTime())) return <>—</>;
  return (
    <>
      <span className="block whitespace-nowrap">
        {d.toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' })}
      </span>
      <span className="block whitespace-nowrap text-[11px] font-normal text-body-color dark:text-body-color-dark">
        {d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}
      </span>
    </>
  );
};

interface Props {
  items: HistorialItem[];
}

export const HistorialTabla: React.FC<Props> = ({ items }) => {
  const [abierto, setAbierto] = useState<string | number | null>(null);
  return (
    <div className="overflow-hidden rounded-xl border border-stroke dark:border-stroke-dark">
      <TablaDatos
        sinMarco
        filas={items}
        clave={(it) => it.id}
        nombre="eventos"
        vacio="No hay eventos para mostrar."
        tituloAcciones=""
        detalleFila={(it) => (abierto === it.id && it.detalle ? it.detalle : null)}
        columnas={[
          {
            titulo: 'Fecha',
            render: (it) => (
              <span className="font-medium">
                <FechaDosLineas valor={it.fecha} />
              </span>
            ),
          },
          {
            titulo: 'Evento',
            render: (it) => (
              <div className="flex flex-wrap items-center gap-1.5">
                {it.badge && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${it.badgeClase || 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}
                  >
                    {it.badge}
                  </span>
                )}
                <span className="font-semibold">{it.titulo}</span>
              </div>
            ),
          },
          {
            titulo: 'Resumen',
            render: (it) => (
              <span className="text-body-color dark:text-body-color-dark">{it.resumen ?? it.descripcion ?? '—'}</span>
            ),
          },
          {
            titulo: 'Responsable',
            render: (it) => <span className="text-body-color dark:text-body-color-dark">{it.usuario || '—'}</span>,
          },
        ]}
        acciones={(it) =>
          it.onDetalle ? (
            <Boton variante="secondary" tamano="sm" type="button" onClick={it.onDetalle}>
              Detalles
              <VscArrowRight className="h-3.5 w-3.5" />
            </Boton>
          ) : it.detalle ? (
            <Boton
              variante="secondary"
              tamano="sm"
              type="button"
              onClick={() => setAbierto(abierto === it.id ? null : it.id)}
              aria-expanded={abierto === it.id}
            >
              Detalles
              {abierto === it.id ? (
                <VscChevronDown className="h-3.5 w-3.5" />
              ) : (
                <VscChevronRight className="h-3.5 w-3.5" />
              )}
            </Boton>
          ) : (
            <span className="text-body-color/50">—</span>
          )
        }
      />
    </div>
  );
};
