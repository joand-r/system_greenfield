import React, { useEffect, useState } from 'react';
import { VscArrowDown, VscArrowUp, VscCircleSlash } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { TablaDatos, BotonFila, EstadoPill, type Columna } from '../../components/ui/TablaDatos';
import { BotonNuevo } from '../../components/ui/Boton';
import { BarraPeriodo, usePeriodo } from '../../components/reportes/Periodo';
import { ModalMovimiento, type TipoMovimiento } from '../../components/recepcion/ModalMovimiento';
import { ModalMotivo } from '../../components/recepcion/ModalMotivo';
import { fechaDMA } from '../../components/reportes/modelo';
import {
  inventarioOficinaService,
  type Entrada,
  type LineaMovimiento,
  type OpcionesInventario,
  type Salida,
} from '../../services/recepcion/inventario.service';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { comoErrorApp } from '../../utils/errores';

type Fila = Entrada | Salida;

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 2 });
const Lineas: React.FC<{ lineas: LineaMovimiento[]; tachado: boolean }> = ({ lineas, tachado }) => (
  <ul className={`space-y-0.5 ${tachado ? 'line-through' : ''}`}>
    {lineas.map((l) => (
      <li key={l.itemId} className="text-[11px]">
        <b className="text-black dark:text-white">
          {num(l.cantidad)} {l.unidad}
        </b>{' '}
        <span className="text-body-color dark:text-body-color-dark">{l.item}</span>
      </li>
    ))}
  </ul>
);

export const MovimientosOficinaPage: React.FC<{ tipo: TipoMovimiento }> = ({ tipo }) => {
  const entrada = tipo === 'entrada';
  const { tienePermiso } = useAuth();
  const toast = useToast();
  const registra = tienePermiso('rec_inventario_registrar');
  const periodo = usePeriodo('30');
  const { desde, hasta } = periodo.rango;
  const [filas, setFilas] = useState<Fila[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [opciones, setOpciones] = useState<OpcionesInventario | null>(null);
  const [nuevo, setNuevo] = useState(false);
  const [anulando, setAnulando] = useState<Fila | null>(null);

  const cargar = async () => {
    try {
      const r = entrada
        ? await inventarioOficinaService.entradas(desde, hasta)
        : await inventarioOficinaService.salidas(desde, hasta);
      setFilas(r.filas);
      setTotal(r.total);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error(`No se pudieron cargar las ${entrada ? 'entradas' : 'salidas'}`, e?.message);
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => {
    document.title = `${entrada ? 'Entradas' : 'Salidas'} | Recepción`;
  }, [entrada]);
  useEffect(() => {
    setCargando(true);
    cargar();
  }, [desde, hasta, tipo]);

  const abrirNuevo = async () => {
    try {
      setOpciones(await inventarioOficinaService.opciones());
      setNuevo(true);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo abrir el formulario', e?.message);
    }
  };

  const anulada = (f: Fila) => ('anulada' in f ? f.anulada : false);
  const columnas: Columna<Fila>[] = [
    {
      titulo: entrada ? 'Entrada' : 'Salida',
      render: (f) => (
        <div>
          <p className={`font-bold text-primary dark:text-white ${anulada(f) ? 'line-through' : ''}`}>{f.numero}</p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">{fechaDMA(f.fecha)}</p>
        </div>
      ),
    },
    {
      titulo: entrada ? 'Proveedor' : 'Recibe',
      render: (f) => (
        <div>
          <p className="font-semibold text-black dark:text-white">
            {(entrada ? (f as Entrada).contacto : (f as Salida).entregadoA) || '—'}
          </p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            {(entrada ? (f as Entrada).referencia : (f as Salida).motivo) || ''}
          </p>
        </div>
      ),
    },
    { titulo: 'Ítems', render: (f) => <Lineas lineas={f.lineas} tachado={anulada(f)} /> },
    {
      titulo: 'Estado',
      render: (f) =>
        anulada(f) ? (
          <EstadoPill tono="neutro">Anulada</EstadoPill>
        ) : (
          <EstadoPill tono={entrada ? 'ok' : 'info'}>{entrada ? 'Ingresó' : 'Entregado'}</EstadoPill>
        ),
    },
  ];

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={entrada ? VscArrowDown : VscArrowUp}
        titulo={entrada ? 'Entradas' : 'Salidas'}
        regresarA="/admin/recepcion/inventario"
        acciones={
          registra && (
            <BotonNuevo onClick={() => void abrirNuevo()}>{entrada ? 'Nueva entrada' : 'Nueva salida'}</BotonNuevo>
          )
        }
      />

      <div className="tarjeta p-4">
        <BarraPeriodo control={periodo} />
      </div>

      <TablaDatos
        filas={filas}
        columnas={columnas}
        cargando={cargando}
        clave={(f) => f.id}
        colorFila={(f) => (anulada(f) ? 'neutro' : entrada ? 'ok' : 'info')}
        claseFila={(f) => (anulada(f) ? 'opacity-60' : '')}
        busqueda={(f) =>
          `${f.numero} ${'contacto' in f ? (f.contacto ?? '') : f.entregadoA} ${'referencia' in f ? (f.referencia ?? '') : (f.motivo ?? '')} ${f.lineas.map((l) => l.item).join(' ')}`
        }
        placeholder="Buscar por número, persona o ítem..."
        iconoVacio={entrada ? VscArrowDown : VscArrowUp}
        nombre={entrada ? 'entradas' : 'salidas'}
        porPagina={15}
        vacio="No hay registros en este período."
        pie={
          total > filas.length ? (
            <p className="p-3 text-center text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              Se muestran los {filas.length} más recientes de {total}. Acorta el período para ver el resto.
            </p>
          ) : undefined
        }
        acciones={
          registra
            ? (f) =>
                anulada(f) ? null : (
                  <BotonFila icono={VscCircleSlash} titulo="Anular" tono="peligro" onClick={() => setAnulando(f)} />
                )
            : undefined
        }
      />

      {nuevo && opciones && (
        <ModalMovimiento
          tipo={tipo}
          opciones={opciones}
          onClose={() => setNuevo(false)}
          onGuardado={() => {
            setNuevo(false);
            cargar();
          }}
        />
      )}
      {anulando && (
        <ModalMotivo
          titulo={`Anular ${anulando.numero}`}
          accion={entrada ? 'Anular entrada' : 'Anular salida'}
          onClose={() => setAnulando(null)}
          onConfirmar={async (m) => {
            if (entrada) await inventarioOficinaService.anularEntrada(anulando.id, m);
            else await inventarioOficinaService.anularSalida(anulando.id, m);
            toast.success(entrada ? 'Entrada anulada' : 'Salida anulada');
            setAnulando(null);
            cargar();
          }}
        />
      )}
    </div>
  );
};

export const EntradasOficinaPage: React.FC = () => <MovimientosOficinaPage tipo="entrada" />;
export const SalidasOficinaPage: React.FC = () => <MovimientosOficinaPage tipo="salida" />;
