import React, { useEffect, useMemo, useState } from 'react';
import { VscCheckAll, VscComment, VscError, VscListFlat, VscPass, VscSend } from 'react-icons/vsc';
import { PaginaProp } from '../../components/propiedades/comunes';
import { ModalSolicitud } from '../../components/propiedades/modales/ModalSolicitud';
import { ModalDetalleSolicitud } from '../../components/propiedades/modales/ModalDetalleSolicitud';
import {
  ESTADOS_SOLICITUD,
  EtiquetasSolicitud,
  InsigniaSolicitud,
} from '../../components/propiedades/dominio/solicitudes';
import { bs, fechaCorta } from '../../components/propiedades/dominio/format';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { BotonNuevo } from '../../components/ui/Boton';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import type { SolicitudMant } from '../../components/propiedades/types';

type Filtro = 'todas' | 'observada' | 'aprobada' | 'rechazada' | 'ejecutada';

export const SolicitudesPage: React.FC = () => {
  const p = usePropiedades();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [nueva, setNueva] = useState(false);
  const [abierta, setAbierta] = useState<number | null>(null);
  useEffect(() => {
    document.title = 'Solicitudes | Propiedades';
  }, []);

  const todas = useMemo(
    () => p.e.solicitudes.filter((s) => p.enVisibles(s.propiedadId)).sort((a, b) => b.id - a.id),
    [p.e.solicitudes, p.visibles],
  );
  const cuenta = (f: Filtro) => todas.filter((s) => (f === 'todas' ? true : s.estado === f)).length;
  const filas = todas.filter((s) => filtro === 'todas' || s.estado === filtro);
  const seleccionada = abierta != null ? p.e.solicitudes.find((s) => s.id === abierta) : undefined;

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
          <p className="text-[11px] text-body-color dark:text-body-color-dark">{s.equipoCodigo}</p>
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
            {s.montoAprobado != null ? <b>{bs(s.montoAprobado)}</b> : <b>{bs(s.montoEstimado)}</b>}
            <p className="text-[11px] text-body-color dark:text-body-color-dark">
              {s.montoAprobado != null ? 'aprobado' : 'estimado'}
            </p>
          </div>
        ) : (
          <span className="text-body-color dark:text-body-color-dark">—</span>
        ),
    },
  ];

  return (
    <PaginaProp
      sinPropiedad
      titulo="Solicitudes de mantenimiento"
      icono={VscSend}
      acciones={p.puede.solicitudes && <BotonNuevo onClick={() => setNueva(true)}>Nueva solicitud</BotonNuevo>}
    >
      <TarjetasFiltro<Filtro>
        etiqueta="Filtrar"
        valor={filtro}
        onChange={setFiltro}
        opciones={[
          { valor: 'todas', titulo: 'Todas', icono: VscListFlat, tono: 'primario', cuenta: cuenta('todas') },
          {
            valor: 'observada',
            titulo: ESTADOS_SOLICITUD.observada.etiqueta + 's',
            icono: VscComment,
            tono: 'aviso',
            cuenta: cuenta('observada'),
          },
          {
            valor: 'aprobada',
            titulo: ESTADOS_SOLICITUD.aprobada.etiqueta + 's',
            icono: VscPass,
            tono: 'ok',
            cuenta: cuenta('aprobada'),
          },
          {
            valor: 'rechazada',
            titulo: ESTADOS_SOLICITUD.rechazada.etiqueta + 's',
            icono: VscError,
            tono: 'peligro',
            cuenta: cuenta('rechazada'),
          },
          {
            valor: 'ejecutada',
            titulo: ESTADOS_SOLICITUD.ejecutada.etiqueta + 's',
            icono: VscCheckAll,
            tono: 'violeta',
            cuenta: cuenta('ejecutada'),
          },
        ]}
      />

      <TablaDatos
        filas={filas}
        columnas={columnas}
        colorFila={(s) => ESTADOS_SOLICITUD[s.estado].tono}
        clave={(s) => s.id}
        onFila={(s) => setAbierta(s.id)}
        busqueda={(s) => `${s.numero} ${s.equipo} ${s.equipoCodigo} ${s.descripcion} ${s.solicitante}`}
        placeholder="Buscar solicitud, equipo o trabajo..."
        nombre="solicitudes"
        vacio={
          todas.length === 0 ? 'Todavía no hay solicitudes de mantenimiento.' : 'No hay solicitudes en ese estado.'
        }
      />

      {nueva && <ModalSolicitud onClose={() => setNueva(false)} />}
      {seleccionada && <ModalDetalleSolicitud solicitud={seleccionada} onClose={() => setAbierta(null)} />}
    </PaginaProp>
  );
};

export default SolicitudesPage;
