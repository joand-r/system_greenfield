import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { VscAccount, VscCalendar, VscCheck, VscReport } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import { hoyISO, horaAhora } from '../../utils/fecha';
import type { VehiculoControl } from '../../components/vehiculos/types';
import { FotosActividad, SelectorVehiculo } from '../../components/vehiculos/registro';
import type { FotoItem } from '../../components/vehiculos/registro';
import { Boton } from '../../components/ui/Boton';

const MAX_DESCRIPCION = 500;

const Chip: React.FC<{ icono: React.ElementType; texto: string }> = ({ icono: Icono, texto }) => (
  <span className="inline-flex items-center gap-2 rounded-full bg-gray-light px-3 py-1.5 text-xs font-bold text-black dark:bg-white/10 dark:text-white">
    <Icono className="h-4 w-4 text-primary dark:text-white/70" />
    {texto}
  </span>
);

/** Incidencia: lo que la encargada ve de una camioneta (mal uso, llaves, etc.). Solo placa, descripción breve y fotos opcionales. */
export const RegistrarIncidenciaPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [vehiculo, setVehiculo] = useState<VehiculoControl | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [fotos, setFotos] = useState<FotoItem[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const volver = params.get('vehiculo') ? `/admin/panel/vehiculos/control/${params.get('vehiculo')}` : '/admin/panel/vehiculos/control';

  useEffect(() => {
    document.title = 'Registrar incidencia | Control Vehicular';
    const id = params.get('vehiculo');
    if (id) vehiculoService.obtenerVehiculo(id).then(setVehiculo).catch(() => undefined);
  }, []);

  const guardar = async () => {
    const e: Record<string, string> = {};
    if (!vehiculo) e.vehiculo = 'Busca y selecciona la camioneta.';
    if (!descripcion.trim()) e.descripcion = 'Describe brevemente lo que viste.';
    setErrores(e);
    if (Object.keys(e).length) return;

    showLoading('Registrando incidencia');
    try {
      const creada = await vehiculoService.crearIncidencia({
        activo_id: vehiculo!.id,
        descripcion: descripcion.trim(),
        fotos: fotos.map((f) => f.url),
        fecha: hoyISO(),
        hora: horaAhora(),
      });
      toast.success('Incidencia registrada', `${vehiculo!.placa} · ${creada.codigo}`);
      navigate(`/admin/panel/vehiculos/control/actividad/${creada.id}`, { replace: true });
    } catch (err: any) {
      toast.error('No se pudo registrar', err.message || 'Revisa los datos e intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 font-fruitela">
      <BotonRegresar a={volver} destino="Control Vehicular" />

      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
          <VscReport className="h-6 w-6" />
        </span>
        <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Registrar incidencia</h1>
      </div>

      <div className="space-y-6 rounded-3xl border border-stroke bg-gray-light/50 p-5 dark:border-stroke-dark dark:bg-white/[0.02] sm:p-6">
        <CampoFormulario etiqueta="Vehículo (placa)" requerido error={errores.vehiculo}>
          <SelectorVehiculo value={vehiculo} onChange={(v) => { setVehiculo(v); setErrores({}); }} />
        </CampoFormulario>

        {vehiculo && (
          <div className="flex flex-wrap gap-2">
            <Chip icono={VscAccount} texto={vehiculo.comercial_actual || 'Sin responsable asignado'} />
            <Chip icono={VscCalendar} texto={hoyISO().split('-').reverse().join('/')} />
          </div>
        )}

        <CampoFormulario etiqueta="Descripción" requerido error={errores.descripcion}>
          <textarea
            rows={4}
            maxLength={MAX_DESCRIPCION}
            className="campo resize-none"
            value={descripcion}
            onChange={(e) => { setDescripcion(e.target.value); setErrores({}); }}
          />
          <p className="mt-1 text-right text-[11px] text-body-color dark:text-body-color-dark">{descripcion.length}/{MAX_DESCRIPCION}</p>
        </CampoFormulario>

        <FotosActividad fotos={fotos} onChange={setFotos} etiqueta="Fotos (opcional)" />
      </div>

      <div className="flex items-center justify-between">
        <Boton type="button" onClick={() => navigate(volver)} variante="secondary">Cancelar</Boton>
        <Boton type="button" onClick={guardar}>
          <VscCheck className="h-4 w-4" />
          Registrar incidencia
        </Boton>
      </div>
    </div>
  );
};

export default RegistrarIncidenciaPage;
