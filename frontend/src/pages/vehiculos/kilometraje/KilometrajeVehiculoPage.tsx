import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { VscFilePdf } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { Boton } from '../../../components/ui/Boton';
import { EstadoPill } from '../../../components/ui/TablaDatos';
import { ModalReporteVehiculo } from '../../../components/vehiculos';
import { HistorialKilometraje } from '../../../components/vehiculos/kilometraje/HistorialKilometraje';
import { FUENTE_KM, SITUACION, haceDias, km } from '../../../components/vehiculos/kilometraje/textos';
import { fechaCorta } from '../../../components/recepcion/fechas';
import { useAuth } from '../../../contexts/AuthContext';
import { useToast } from '../../../contexts/ToastContext';
import { comoErrorApp } from '../../../utils/errores';
import {
  kilometrajeService,
  type AccionRevision,
  type HistorialVehiculo,
  type LecturaVehiculo,
} from '../../../services/vehiculos/kilometraje.service';

const DIAS_RESUMEN = 30;

const Dato: React.FC<{ etiqueta: string; valor: React.ReactNode; detalle?: React.ReactNode }> = ({
  etiqueta,
  valor,
  detalle,
}) => (
  <div className="tarjeta p-4">
    <p className="text-[10px] font-bold uppercase text-gray-400">{etiqueta}</p>
    <p className="mt-1 font-titulo text-2xl font-bold leading-none text-black dark:text-white">{valor}</p>
    {detalle && <p className="mt-1.5 text-[11px] text-body-color dark:text-body-color-dark">{detalle}</p>}
  </div>
);

export const KilometrajeVehiculoPage: React.FC = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRevisar = tienePermiso('vehiculos_registrar');
  const [datos, setDatos] = useState<HistorialVehiculo | null>(null);
  const [cargando, setCargando] = useState(true);
  const [trabajando, setTrabajando] = useState<number | null>(null);
  const [reporte, setReporte] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setDatos(await kilometrajeService.historial(Number(id)));
    } catch (causa) {
      toast.error('No se pudo cargar el kilometraje', comoErrorApp(causa)?.message);
      navigate('/admin/panel/vehiculos/kilometraje', { replace: true });
    } finally {
      setCargando(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    document.title = 'Kilometraje de la camioneta | Vehículos';
    cargar();
  }, [cargar]);

  const revisar = async (l: LecturaVehiculo, accion: AccionRevision) => {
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

  const v = datos?.vehiculo;
  const lecturas = datos?.lecturas ?? [];
  const resumen = useMemo(() => {
    const validas = lecturas.filter((l) => l.estado === 'VALIDA');
    const desde = new Date(Date.now() - DIAS_RESUMEN * 86400000).toISOString().slice(0, 10);
    const recientes = validas.filter((l) => l.fecha >= desde);
    const entre = validas.map((l) => l.recorridos).filter((r): r is number => r != null && r > 0);
    const ultimas = entre.slice(0, 10);
    return {
      cargas: recientes.length,
      recorridos: recientes.reduce((t, l) => t + (l.recorridos ?? 0), 0),
      promedio: ultimas.length ? Math.round(ultimas.reduce((t, r) => t + r, 0) / ultimas.length) : null,
    };
  }, [lecturas]);

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={LiaTruckPickupSolid}
        titulo={v ? v.placa : 'Kilometraje'}
        descripcion={v ? [v.nombre, v.asignadoA && `Asignada a ${v.asignadoA}`].filter(Boolean).join(' · ') : undefined}
        regresarA="/admin/panel/vehiculos/kilometraje"
        meta={v && v.pendientes > 0 ? `${v.pendientes} por revisar` : undefined}
        acciones={
          <Boton icono={VscFilePdf} variante="secondary" onClick={() => setReporte(true)}>
            Reporte de la camioneta
          </Boton>
        }
      />

      {v && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Dato
            etiqueta="Km actual"
            valor={km(v.kmActual)}
            detalle={
              v.fechaUltima ? (
                <span className="flex flex-wrap items-center gap-1.5">
                  <EstadoPill tono={SITUACION[v.estadoKm].tono}>{SITUACION[v.estadoKm].texto}</EstadoPill>
                  {fechaCorta(v.fechaUltima)} · {haceDias(v.diasSinLectura)}
                  {v.fuenteKm ? ` · ${FUENTE_KM[v.fuenteKm] ?? v.fuenteKm}` : ''}
                </span>
              ) : (
                'Sin ningún registro de km'
              )
            }
          />
          <Dato etiqueta={`Cargas · ${DIAS_RESUMEN} días`} valor={resumen.cargas} />
          <Dato etiqueta={`Recorrido · ${DIAS_RESUMEN} días`} valor={km(resumen.recorridos)} />
          <Dato
            etiqueta="Entre cargas"
            valor={resumen.promedio == null ? '—' : km(resumen.promedio)}
            detalle="Promedio de las últimas 10"
          />
        </div>
      )}

      <HistorialKilometraje
        lecturas={lecturas}
        cargando={cargando}
        puedeRevisar={puedeRevisar}
        trabajando={trabajando}
        onRevisar={revisar}
      />

      {reporte && <ModalReporteVehiculo isOpen vehiculoId={id} onClose={() => setReporte(false)} />}
    </div>
  );
};

export default KilometrajeVehiculoPage;
