import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { VscCheck, VscHistory, VscSync, VscTrash } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { Boton } from '../../../components/ui/Boton';
import { Pestanas } from '../../../components/ui/Pestanas';
import { BotonFila, EstadoPill, TablaDatos } from '../../../components/ui/TablaDatos';
import { HistorialKilometraje } from '../../../components/vehiculos/kilometraje/HistorialKilometraje';
import {
  ETIQUETA_MOTIVO,
  PUEDE_APROBARSE,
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
  type DiagnosticoHoja,
  type LecturaPorRevisar,
  type ResumenKilometraje,
  type SituacionKm,
  type VehiculoKm,
} from '../../../services/vehiculos/kilometraje.service';

const ResumenLecturaHoja: React.FC<{ d: DiagnosticoHoja }> = ({ d }) => {
  const ignoradas = d.sinId + d.idRepetido + d.sinFecha;
  return (
    <details className="rounded-xl bg-white px-4 py-3 text-xs text-body-color shadow-sm dark:bg-gray-dark dark:text-body-color-dark">
      <summary className="cursor-pointer font-semibold text-black dark:text-white">
        Qué se leyó de la hoja
        {ignoradas > 0 && (
          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
            {ignoradas} filas ignoradas
          </span>
        )}
      </summary>
      <ul className="mt-2 space-y-1">
        <li>Última fila con datos en la hoja: {d.ultimaFilaConDatos}</li>
        <li>Filas con kilometraje: {d.conKm}</li>
        <li>
          Filas leídas: {d.leidas}
          {d.ultimaFilaLeida ? ` (la última, la fila ${d.ultimaFilaLeida})` : ''}
        </li>
        {d.eliminadas > 0 && <li>Retiradas por haber desaparecido de la hoja: {d.eliminadas}</li>}
        {d.eliminacionOmitida > 0 && (
          <li className="font-semibold text-amber-700 dark:text-amber-300">
            La hoja ya no trae {d.eliminacionOmitida} lecturas guardadas; no se retiran solas. Pulsa «Leer la hoja
            ahora» si es correcto.
          </li>
        )}
        {d.sinId > 0 && <li>Ignoradas por no tener ID: {d.sinId}</li>}
        {d.idRepetido > 0 && <li>Ignoradas por ID repetido: {d.idRepetido}</li>}
        {d.sinFecha > 0 && (
          <li>
            Ignoradas por fecha ilegible: {d.sinFecha}. Filas: {d.filasSinFecha.join(', ')}
            {d.sinFecha > d.filasSinFecha.length ? '…' : ''}. Ejemplos: {d.ejemplosFecha.join(' | ')}
          </li>
        )}
      </ul>
    </details>
  );
};

type Vista = 'todas' | SituacionKm | 'revisar';

const hora = (iso: string) =>
  new Date(iso).toLocaleString('es-BO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const KilometrajePage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const toast = useToast();
  const puedeRevisar = tienePermiso('vehiculos_registrar');
  const [resumen, setResumen] = useState<ResumenKilometraje | null>(null);
  const [porRevisar, setPorRevisar] = useState<LecturaPorRevisar[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [vista, setVista] = useState<Vista>('todas');
  const [historial, setHistorial] = useState<VehiculoKm | null>(null);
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
      const r = await kilometrajeService.sincronizar();
      toast.success(
        'Hoja leída',
        `${r.leidas} filas leídas, ${r.nuevas} nuevas${r.eliminadas ? `, ${r.eliminadas} retiradas porque ya no están en la hoja` : ''}.`,
      );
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
    () => (vista === 'todas' || vista === 'revisar' ? vehiculos : vehiculos.filter((v) => v.estadoKm === vista)),
    [vehiculos, vista],
  );
  const t = resumen?.totales;
  const ultima = resumen?.ultimaSincronizacion;

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={LiaTruckPickupSolid}
        titulo="Kilometraje"
        descripcion="Kilometraje al día de cada camioneta, leído de las rendiciones de combustible"
        regresarA="/admin/panel/vehiculos"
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
      {ultima && (
        <p
          className={`text-xs ${ultima.error ? 'font-semibold text-red-600 dark:text-red-400' : 'text-body-color dark:text-body-color-dark'}`}
        >
          {ultima.error
            ? `La última lectura de la hoja falló (${hora(ultima.terminadaEn)}): ${ultima.error}`
            : `Hoja leída el ${hora(ultima.terminadaEn)} · ${ultima.leidas ?? 0} filas, ${ultima.nuevas ?? 0} nuevas · ${ultima.origen === 'AUTO' ? 'automática' : 'manual'}`}
        </p>
      )}

      {resumen?.diagnosticoHoja && <ResumenLecturaHoja d={resumen.diagnosticoHoja} />}

      <Pestanas<Vista>
        ariaLabel="Estado del kilometraje"
        valor={vista}
        onCambio={setVista}
        opciones={[
          { id: 'todas', label: 'Todas', cantidad: vehiculos.length },
          { id: 'AL_DIA', label: 'Al día', cantidad: t?.alDia ?? 0 },
          { id: 'DESACTUALIZADA', label: 'Desactualizadas', cantidad: t?.desactualizadas ?? 0 },
          { id: 'SIN_LECTURAS', label: 'Sin lecturas', cantidad: t?.sinLecturas ?? 0 },
          { id: 'revisar', label: 'Por revisar', cantidad: t?.porRevisar ?? 0 },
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
          vacio="No hay camionetas en esta vista."
          nombre="camionetas"
          colorFila={(v) => SITUACION[v.estadoKm].tono}
          onFila={setHistorial}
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
              render: (v) => (
                <div>
                  <p className="text-sm font-bold">{km(v.kmActual)}</p>
                  {v.kmControl != null && v.kmActual != null && v.kmControl !== v.kmActual && (
                    <p className="text-[11px] text-body-color dark:text-body-color-dark">
                      En control: {km(v.kmControl)}
                    </p>
                  )}
                </div>
              ),
            },
            {
              titulo: 'Última lectura',
              render: (v) =>
                v.fechaUltima ? (
                  <div>
                    <p>{fechaCorta(v.fechaUltima)}</p>
                    <p className="text-[11px] text-body-color dark:text-body-color-dark">
                      {haceDias(v.diasSinLectura)}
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
            <BotonFila icono={VscHistory} titulo="Ver historial" tono="info" onClick={() => setHistorial(v)} />
          )}
        />
      )}

      {historial && (
        <HistorialKilometraje
          vehiculo={historial}
          puedeRevisar={puedeRevisar}
          onClose={() => setHistorial(null)}
          onCambio={cargar}
        />
      )}
    </div>
  );
};

export default KilometrajePage;
