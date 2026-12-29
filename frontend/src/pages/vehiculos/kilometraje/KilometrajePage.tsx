import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LiaGasPumpSolid, LiaTruckPickupSolid } from 'react-icons/lia';
import { VscCheck, VscSync, VscTrash, VscWarning, VscWatch } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { Boton } from '../../../components/ui/Boton';
import { TarjetasFiltro } from '../../../components/ui/TarjetasFiltro';
import { BotonFila, EstadoPill, TablaDatos } from '../../../components/ui/TablaDatos';
import {
  ETIQUETA_MOTIVO,
  PUEDE_APROBARSE,
  FUENTE_KM,
  SITUACION,
  haceDias,
  km,
} from '../../../components/vehiculos/kilometraje/textos';
import { fechaCorta } from '../../../components/recepcion/fechas';
import { useAuth } from '../../../contexts/AuthContext';
import { useToast } from '../../../contexts/ToastContext';
import { comoErrorApp } from '../../../utils/errores';
import {
  kilometrajeService,
  type AccionRevision,
  type LecturaPorRevisar,
  type ResumenKilometraje,
} from '../../../services/vehiculos/kilometraje.service';

type Vista = 'asignadas' | 'desactualizadas' | 'revisar';

const hora = (iso: string) =>
  new Date(iso).toLocaleString('es-BO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const KilometrajePage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const puedeRevisar = tienePermiso('vehiculos_registrar');
  const [resumen, setResumen] = useState<ResumenKilometraje | null>(null);
  const [porRevisar, setPorRevisar] = useState<LecturaPorRevisar[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [vista, setVista] = useState<Vista>('asignadas');
  const [trabajando, setTrabajando] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    try {
      const [r, p] = await Promise.all([kilometrajeService.resumen(), kilometrajeService.porRevisar()]);
      setResumen(r);
      setPorRevisar(p);
    } catch (causa) {
      toast.error('No se pudo cargar el kilometraje', comoErrorApp(causa)?.message);
    } finally {
      setCargando(false);
    }
  }, [toast]);

  useEffect(() => {
    document.title = 'Kilometraje | Vehículos';
    cargar();
  }, [cargar]);

  const sincronizar = async () => {
    setSincronizando(true);
    try {
      await kilometrajeService.sincronizar();
      toast.success('Hoja leída', 'El kilometraje está al día con la hoja.');
      await cargar();
    } catch (causa) {
      toast.error('No se pudo leer la hoja', comoErrorApp(causa)?.message);
      await cargar();
    } finally {
      setSincronizando(false);
    }
  };

  const revisar = async (l: LecturaPorRevisar, accion: AccionRevision) => {
    setTrabajando(l.id);
    try {
      await kilometrajeService.revisar(l.id, accion);
      await cargar();
    } catch (causa) {
      toast.error('No se pudo guardar', comoErrorApp(causa)?.message);
    } finally {
      setTrabajando(null);
    }
  };

  const vehiculos = useMemo(() => resumen?.vehiculos ?? [], [resumen]);
  const filas = useMemo(
    () =>
      vista === 'desactualizadas'
        ? vehiculos
            .filter((v) => v.estadoKm !== 'AL_DIA')
            .sort((a, b) => (b.diasSinLectura ?? Infinity) - (a.diasSinLectura ?? Infinity))
        : vehiculos,
    [vehiculos, vista],
  );
  const verCargas = (id: number) => navigate(`/admin/panel/vehiculos/kilometraje/${id}`);
  const t = resumen?.totales;
  const ultima = resumen?.ultimaSincronizacion;

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={LiaTruckPickupSolid}
        titulo="Kilometraje"
        regresarA="/admin/panel/vehiculos"
        meta={ultima && !ultima.error ? `Hoja leída el ${hora(ultima.terminadaEn)}` : undefined}
        acciones={
          puedeRevisar && resumen?.configurada ? (
            <Boton icono={VscSync} cargando={sincronizando} textoCargando="Leyendo…" onClick={sincronizar}>
              Leer la hoja ahora
            </Boton>
          ) : undefined
        }
      />

      {resumen && !resumen.configurada && (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-xs font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
          La hoja todavía no está conectada en el servidor. Cuando se configure, el kilometraje se actualiza solo.
        </div>
      )}
      {ultima?.error && (
        <div className="rounded-xl bg-red-100 px-4 py-3 text-xs font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-300">
          La última lectura de la hoja falló ({hora(ultima.terminadaEn)}): {ultima.error}
        </div>
      )}

      <TarjetasFiltro<Vista>
        etiqueta="Qué mostrar del kilometraje"
        valor={vista}
        onChange={setVista}
        columnasMovil={1}
        opciones={[
          {
            valor: 'asignadas',
            titulo: 'Asignadas',
            icono: LiaTruckPickupSolid,
            tono: 'primario',
            cuenta: t?.asignadas ?? null,
          },
          {
            valor: 'desactualizadas',
            titulo: 'Desactualizadas',
            icono: VscWatch,
            tono: 'aviso',
            cuenta: t?.desactualizadas ?? null,
            detalle: resumen ? `más de ${resumen.diasAlDia} días sin registro` : undefined,
          },
          {
            valor: 'revisar',
            titulo: 'Por revisar de la hoja',
            icono: VscWarning,
            tono: 'peligro',
            cuenta: t?.porRevisar ?? null,
          },
        ]}
      />

      {vista === 'revisar' ? (
        <TablaDatos
          filas={porRevisar}
          cargando={cargando}
          clave={(l) => l.id}
          busqueda={(l) => `${l.placa ?? ''} ${l.vehiculo ?? ''} ${l.responsable ?? ''}`}
          placeholder="Buscar por placa, camioneta o responsable..."
          iconoVacio={VscCheck}
          vacio="No hay lecturas por revisar."
          nombre="lecturas"
          colorFila={() => 'aviso'}
          columnas={[
            { titulo: 'Fecha', render: (l) => fechaCorta(l.fecha) },
            {
              titulo: 'Placa',
              render: (l) => <span className="font-bold">{l.placa ?? '—'}</span>,
            },
            {
              titulo: 'Camioneta',
              render: (l) => l.vehiculo ?? '—',
              ocultarMovil: true,
            },
            { titulo: 'Km', render: (l) => km(l.km), derecha: true },
            { titulo: 'Responsable', render: (l) => l.responsable ?? '—', ocultarMovil: true },
            {
              titulo: 'Se compara con',
              ocultarMovil: true,
              render: (l) => (
                <div className="space-y-0.5 text-xs text-body-color dark:text-body-color-dark">
                  <p>
                    Antes:{' '}
                    {l.kmAnterior == null ? '—' : `${km(l.kmAnterior)} · ${fechaCorta(l.fechaAnterior as string)}`}
                  </p>
                  <p>
                    Después:{' '}
                    {l.kmSiguiente == null ? '—' : `${km(l.kmSiguiente)} · ${fechaCorta(l.fechaSiguiente as string)}`}
                  </p>
                </div>
              ),
            },
            { titulo: 'Motivo', render: (l) => <EstadoPill tono="aviso">{ETIQUETA_MOTIVO[l.motivo]}</EstadoPill> },
          ]}
          acciones={
            puedeRevisar
              ? (l) => (
                  <div className="flex items-center justify-end gap-1">
                    {PUEDE_APROBARSE.includes(l.motivo) && (
                      <BotonFila
                        icono={VscCheck}
                        titulo="Aprobar: el km es correcto"
                        tono="ok"
                        cargando={trabajando === l.id}
                        onClick={() => revisar(l, 'APROBAR')}
                      />
                    )}
                    <BotonFila
                      icono={VscTrash}
                      titulo="Descartar esta lectura"
                      tono="peligro"
                      cargando={trabajando === l.id}
                      onClick={() => revisar(l, 'DESCARTAR')}
                    />
                  </div>
                )
              : undefined
          }
        />
      ) : (
        <TablaDatos
          filas={filas}
          cargando={cargando}
          clave={(v) => v.id}
          busqueda={(v) => `${v.placa} ${v.nombre} ${v.asignadoA ?? ''} ${v.responsableUltimo ?? ''}`}
          placeholder="Buscar por placa, camioneta o responsable..."
          iconoVacio={LiaTruckPickupSolid}
          vacio={
            vista === 'desactualizadas'
              ? 'Todas las camionetas asignadas están al día.'
              : 'No hay camionetas asignadas.'
          }
          nombre="camionetas"
          colorFila={(v) => SITUACION[v.estadoKm].tono}
          onFila={(v) => verCargas(v.id)}
          columnas={[
            {
              titulo: 'Camioneta',
              render: (v) => (
                <div>
                  <p className="text-sm font-bold">{v.placa}</p>
                  <p className="text-xs text-body-color dark:text-body-color-dark">{v.nombre}</p>
                </div>
              ),
            },
            { titulo: 'Asignada a', render: (v) => v.asignadoA ?? '—', ocultarMovil: true },
            {
              titulo: 'Km actual',
              derecha: true,
              className: 'whitespace-nowrap',
              render: (v) => (
                <div>
                  <p className="text-sm font-bold">{km(v.kmActual)}</p>
                </div>
              ),
            },
            {
              titulo: 'Último registro',
              render: (v) =>
                v.fechaUltima ? (
                  <div>
                    <p>{fechaCorta(v.fechaUltima)}</p>
                    <p className="text-[11px] text-body-color dark:text-body-color-dark">
                      {haceDias(v.diasSinLectura)}
                      {v.fuenteKm ? ` · ${FUENTE_KM[v.fuenteKm] ?? v.fuenteKm}` : ''}
                      {v.responsableUltimo ? ` · ${v.responsableUltimo}` : ''}
                    </p>
                  </div>
                ) : (
                  '—'
                ),
            },
            {
              titulo: 'Estado',
              render: (v) => (
                <div className="flex flex-wrap items-center gap-1.5">
                  <EstadoPill tono={SITUACION[v.estadoKm].tono}>{SITUACION[v.estadoKm].texto}</EstadoPill>
                  {v.pendientes > 0 && <EstadoPill tono="aviso">{v.pendientes} por revisar</EstadoPill>}
                </div>
              ),
            },
          ]}
          acciones={(v) => (
            <BotonFila
              icono={LiaGasPumpSolid}
              titulo="Ver cargas de combustible"
              tono="info"
              onClick={() => verCargas(v.id)}
            />
          )}
        />
      )}
    </div>
  );
};

export default KilometrajePage;
