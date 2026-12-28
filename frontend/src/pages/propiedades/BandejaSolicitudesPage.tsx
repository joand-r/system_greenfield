import React, { useEffect, useMemo, useState } from 'react';
import { VscChecklist, VscInbox, VscListFlat } from 'react-icons/vsc';
import { PaginaProp } from '../../components/propiedades/comunes';
import { ModalDetalleSolicitud } from '../../components/propiedades/modales/ModalDetalleSolicitud';
import {
  ESTADOS_SOLICITUD,
  EtiquetasSolicitud,
  InsigniaSolicitud,
} from '../../components/propiedades/dominio/solicitudes';
import { bs, fechaCorta } from '../../components/propiedades/dominio/format';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import type { SolicitudMant } from '../../components/propiedades/types';

type Filtro = 'pendientes' | 'revisadas' | 'todas';

const pendiente = (s: SolicitudMant) => s.estado === 'enviada';
const revisada = (s: SolicitudMant) =>
  s.estado === 'aprobada' || s.estado === 'observada' || s.estado === 'rechazada' || s.estado === 'ejecutada';

export const BandejaSolicitudesPage: React.FC = () => {
  const p = usePropiedades();
  const [filtro, setFiltro] = useState<Filtro>('pendientes');
  const [abierta, setAbierta] = useState<number | null>(null);
  useEffect(() => {
    document.title = 'Bandeja de solicitudes | Propiedades';
  }, []);

  const todas = p.e.solicitudes.filter((s) => s.estado !== 'cancelada');
  const cuenta = (f: Filtro) =>
    todas.filter((s) => (f === 'pendientes' ? pendiente(s) : f === 'revisadas' ? revisada(s) : true)).length;
  const urgentes = todas.filter((s) => pendiente(s) && s.urgencia === 'urgente').length;
  const filas = useMemo(() => {
    const l = todas.filter((s) =>
      filtro === 'pendientes' ? pendiente(s) : filtro === 'revisadas' ? revisada(s) : true,
    );
    return filtro === 'pendientes'
      ? l.sort((a, b) => Number(b.urgencia === 'urgente') - Number(a.urgencia === 'urgente') || a.id - b.id)
      : l.sort((a, b) => b.id - a.id);
  }, [p.e.solicitudes, filtro]);
  const seleccionada = abierta != null ? todas.find((s) => s.id === abierta) : undefined;

  const columnas: Columna<SolicitudMant>[] = [
    {
      titulo: 'Solicitud',
      render: (s) => (
        <div>
          <p className="font-bold text-primary dark:text-white">{s.numero}</p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">{fechaCorta(s.fecha)}</p>
        </div>
      ),
    },
    {
      titulo: 'Equipo',
      render: (s) => (
        <div>
          <p className="font-bold text-primary dark:text-white">{s.equipo}</p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            {s.equipoCodigo} · {s.propiedad}
          </p>
        </div>
      ),
    },
    {
      titulo: 'Pedido',
      render: (s) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <EtiquetasSolicitud s={s} />
          </div>
          <p className="max-w-md text-xs text-black dark:text-white">{s.descripcion}</p>
        </div>
      ),
    },
    { titulo: 'Pedida por', render: (s) => s.solicitante },
    { titulo: 'Estado', render: (s) => <InsigniaSolicitud estado={s.estado} /> },
    {
      titulo: 'Monto',
      derecha: true,
      render: (s) =>
        s.montoEstimado > 0 || s.montoAprobado != null ? (
          <div>
            <b>{bs(s.montoAprobado ?? s.montoEstimado)}</b>
            <p className="text-[11px] text-body-color dark:text-body-color-dark">
              {s.montoAprobado != null ? `aprobado · pidió ${bs(s.montoEstimado)}` : 'estimado'}
            </p>
          </div>
        ) : (
          <span className="text-body-color dark:text-body-color-dark">—</span>
        ),
    },
  ];

  return (
    <PaginaProp sinPropiedad titulo="Bandeja de solicitudes" icono={VscInbox}>
      <TarjetasFiltro<Filtro>
        etiqueta="Filtrar"
        valor={filtro}
        onChange={setFiltro}
        opciones={[
          {
            valor: 'pendientes',
            titulo: 'Pendientes',
            icono: VscInbox,
            tono: 'aviso',
            cuenta: cuenta('pendientes'),
            detalle: urgentes > 0 ? `${urgentes} ${urgentes === 1 ? 'urgente' : 'urgentes'}` : undefined,
          },
          { valor: 'revisadas', titulo: 'Revisadas', icono: VscChecklist, tono: 'ok', cuenta: cuenta('revisadas') },
          { valor: 'todas', titulo: 'Todas', icono: VscListFlat, tono: 'primario', cuenta: cuenta('todas') },
        ]}
      />

      <TablaDatos
        filas={filas}
        columnas={columnas}
        colorFila={(s) => (pendiente(s) && s.urgencia === 'urgente' ? 'peligro' : ESTADOS_SOLICITUD[s.estado].tono)}
        clave={(s) => s.id}
        onFila={(s) => setAbierta(s.id)}
        busqueda={(s) => `${s.numero} ${s.equipo} ${s.equipoCodigo} ${s.propiedad} ${s.descripcion} ${s.solicitante}`}
        placeholder="Buscar solicitud, equipo, propiedad o trabajo..."
        nombre="solicitudes"
        vacio={
          todas.length === 0
            ? 'Todavía no hay solicitudes de mantenimiento.'
            : filtro === 'pendientes'
              ? 'No hay solicitudes pendientes.'
              : 'No hay solicitudes revisadas.'
        }
      />

      {seleccionada && <ModalDetalleSolicitud solicitud={seleccionada} onClose={() => setAbierta(null)} />}
    </PaginaProp>
  );
};

export default BandejaSolicitudesPage;
