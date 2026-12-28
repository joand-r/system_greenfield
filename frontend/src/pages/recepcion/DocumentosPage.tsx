import React, { useEffect, useMemo, useState } from 'react';
import { VscArrowDown, VscArrowUp, VscAttach, VscListFlat, VscMail } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { TablaDatos, EstadoPill, type Columna } from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { BotonNuevo } from '../../components/ui/Boton';
import { BarraPeriodo, usePeriodo } from '../../components/reportes/Periodo';
import { ModalDocumento } from '../../components/recepcion/ModalDocumento';
import { ModalDetalleDocumento } from '../../components/recepcion/ModalDetalleDocumento';
import { fechaDMA } from '../../components/reportes/modelo';
import {
  contraparte,
  documentoService,
  type Documento,
  type OpcionesDocumento,
} from '../../services/recepcion/documento.service';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { comoErrorApp } from '../../utils/errores';

type Filtro = 'todos' | 'recibido' | 'enviado';

export const DocumentosPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const toast = useToast();
  const registra = tienePermiso('rec_documentos_registrar');
  const periodo = usePeriodo('30');
  const { desde, hasta } = periodo.rango;
  const [docs, setDocs] = useState<Documento[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [opciones, setOpciones] = useState<OpcionesDocumento | null>(null);
  const [nuevo, setNuevo] = useState(false);
  const [abierto, setAbierto] = useState<number | null>(null);

  const cargar = async () => {
    try {
      const r = await documentoService.listar(desde, hasta);
      setDocs(r.filas);
      setTotal(r.total);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudieron cargar los documentos', e?.message);
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => {
    document.title = 'Documentos | Recepción';
  }, []);
  useEffect(() => {
    setCargando(true);
    cargar();
  }, [desde, hasta]);

  const abrirNuevo = async () => {
    try {
      setOpciones(await documentoService.opciones());
      setNuevo(true);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo abrir el formulario', e?.message);
    }
  };

  const cuenta = (f: Filtro) => docs.filter((d) => f === 'todos' || d.direccion === f).length;
  const filas = useMemo(() => docs.filter((d) => filtro === 'todos' || d.direccion === filtro), [docs, filtro]);
  const seleccionado = docs.find((d) => d.id === abierto) ?? null;

  const columnas: Columna<Documento>[] = [
    {
      titulo: 'Fecha',
      render: (d) => (
        <div>
          <p className="font-bold text-black dark:text-white">{fechaDMA(d.fecha)}</p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">{d.hora}</p>
        </div>
      ),
    },
    {
      titulo: 'Documento',
      render: (d) => (
        <div className="min-w-[10rem]">
          <EstadoPill tono={d.direccion === 'recibido' ? 'info' : 'ok'}>
            {d.direccion === 'recibido' ? 'Recibido' : 'Enviado'}
          </EstadoPill>
          <p className="mt-1 font-bold text-primary dark:text-white">
            {d.direccion === 'enviado' ? 'A ' : 'De '}
            {contraparte(d) || '—'}
          </p>
        </div>
      ),
    },
    {
      titulo: 'Detalle',
      render: (d) =>
        d.direccion === 'enviado' ? (
          <span>{d.ubicacion || '—'}</span>
        ) : (
          <div>
            <p>
              Recibió: <b className="text-black dark:text-white">{d.recibidoPor || '—'}</b>
            </p>
            <p className="text-[11px] text-body-color dark:text-body-color-dark">Para: {d.dirigidoA || '—'}</p>
          </div>
        ),
    },
    {
      titulo: 'Archivos',
      derecha: true,
      render: (d) =>
        d.adjuntos.length ? (
          <span className="inline-flex items-center gap-1 font-bold text-black dark:text-white">
            <VscAttach className="h-4 w-4" /> {d.adjuntos.length}
          </span>
        ) : (
          <span className="text-body-color dark:text-body-color-dark">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscMail}
        titulo="Documentos"
        regresarA="/admin/recepcion"
        acciones={registra && <BotonNuevo onClick={() => void abrirNuevo()}>Nuevo documento</BotonNuevo>}
      />

      <TarjetasFiltro<Filtro>
        etiqueta="Filtrar documentos"
        valor={filtro}
        onChange={setFiltro}
        opciones={[
          {
            valor: 'todos',
            titulo: 'Todos',
            icono: VscListFlat,
            tono: 'primario',
            cuenta: cargando ? null : cuenta('todos'),
          },
          {
            valor: 'recibido',
            titulo: 'Recibidos',
            icono: VscArrowDown,
            tono: 'info',
            cuenta: cargando ? null : cuenta('recibido'),
          },
          {
            valor: 'enviado',
            titulo: 'Enviados',
            icono: VscArrowUp,
            tono: 'ok',
            cuenta: cargando ? null : cuenta('enviado'),
          },
        ]}
      />

      <div className="tarjeta flex flex-wrap items-center gap-3 p-4">
        <BarraPeriodo control={periodo} />
      </div>

      <TablaDatos
        filas={filas}
        columnas={columnas}
        cargando={cargando}
        clave={(d) => d.id}
        colorFila={(d) => (d.direccion === 'recibido' ? 'info' : 'ok')}
        onFila={(d) => setAbierto(d.id)}
        busqueda={(d) => `${contraparte(d) ?? ''} ${d.ubicacion ?? ''} ${d.recibidoPor ?? ''} ${d.dirigidoA ?? ''}`}
        placeholder="Buscar por nombre, ubicación o persona..."
        iconoVacio={VscMail}
        nombre="documentos"
        porPagina={15}
        vacio="No hay documentos en este período."
        pie={
          total > docs.length ? (
            <p className="p-3 text-center text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              Se muestran los {docs.length} más recientes de {total}. Acorta el período para ver el resto.
            </p>
          ) : undefined
        }
      />

      {nuevo && opciones && (
        <ModalDocumento
          opciones={opciones}
          onClose={() => setNuevo(false)}
          onGuardado={() => {
            setNuevo(false);
            cargar();
          }}
        />
      )}
      {seleccionado && <ModalDetalleDocumento documento={seleccionado} onClose={() => setAbierto(null)} />}
    </div>
  );
};

export default DocumentosPage;
