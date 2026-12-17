import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { VscCloudUpload, VscFilePdf } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { SkeletonTimeline } from '../../components/ui/Skeleton';
import { ListaDocumentos, ModalSubirDocumento, ModalVistaPrevia, tamanoLegible } from '../../components/vehiculos/informacion';
import type { DetalleInformacion, DocumentoVehiculo, SubirDocumento, SubirFotos } from '../../components/vehiculos/informacion';
import { informacionVehicularService as servicio } from '../../services/vehiculos/informacionVehicular.service';
import { useToast } from '../../contexts/ToastContext';
import { Boton } from '../../components/ui/Boton';

const Dato: React.FC<{ etiqueta: string; valor?: React.ReactNode }> = ({ etiqueta, valor }) => (
  <div>
    <p className="text-[10px] font-bold uppercase text-gray-400">{etiqueta}</p>
    <p className="mt-0.5 text-sm font-bold text-black dark:text-white">{valor || '—'}</p>
  </div>
);

/** Los documentos de una camioneta: ver, descargar, previsualizar, subir uno nuevo o eliminar */
export const VehiculoInformacionPage: React.FC = () => {
  const { id = '' } = useParams();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [datos, setDatos] = useState<DetalleInformacion | null>(null);
  // El menú de la carpeta ("Subir documento") llega con ?subir=1 y abre el formulario directo
  const [subiendo, setSubiendo] = useState(params.get('subir') === '1');
  const [guardando, setGuardando] = useState(false);
  const [viendo, setViendo] = useState<DocumentoVehiculo | null>(null);
  const [porEliminar, setPorEliminar] = useState<DocumentoVehiculo | null>(null);

  const cargar = useCallback(
    () =>
      servicio
        .detalle(id)
        .then(setDatos)
        .catch((e) => {
          toast.error('Error', e.message || 'No se encontró el vehículo');
          navigate('/admin/panel/vehiculos/info', { replace: true });
        }),
    [id],
  );

  useEffect(() => {
    document.title = 'Documentos del vehículo | Panel General';
    cargar();
  }, [cargar]);

  const guardar = async (d: SubirDocumento | SubirFotos) => {
    setGuardando(true);
    try {
      const r = 'fotos' in d ? await servicio.subirFotos(id, d) : await servicio.subir(id, d);
      const reducido = r.optimizado && r.tamano_original && r.tamano_final ? ` (${tamanoLegible(r.tamano_original)} → ${tamanoLegible(r.tamano_final)}${r.calidad_reducida ? ', con las imágenes un poco más livianas' : ', sin perder calidad'})` : '';
      const fotos = r.paginas ? ` (${r.paginas} ${r.paginas === 1 ? 'foto' : 'fotos'} en un PDF de ${tamanoLegible(r.tamano_final || 0)})` : '';
      toast.success('Listo', `Documento guardado${r.paginas ? fotos : reducido}`);
      setSubiendo(false);
      await cargar();
    } catch (e: any) {
      toast.error('Error', e.message || 'No se pudo subir el documento');
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    if (!porEliminar) return;
    try {
      await servicio.eliminar(porEliminar.id);
      toast.success('Listo', 'Documento eliminado');
      setPorEliminar(null);
      await cargar();
    } catch (e: any) {
      toast.error('Error', e.message || 'No se pudo eliminar');
    }
  };

  const accion = (fn: () => Promise<void>) => fn().catch((e: any) => toast.error('Error', e.message || 'No se pudo descargar el documento'));
  const v = datos?.vehiculo;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 font-fruitela">
      <EncabezadoPagina
        titulo={v ? [v.placa, v.comercial_actual].filter(Boolean).join(' - ') : 'Vehículo'}
        icono={VscFilePdf}
        regresarA="/admin/panel/vehiculos/info"
        acciones={
          <Boton type="button" onClick={() => setSubiendo(true)} disabled={!datos}>
            <VscCloudUpload className="h-4 w-4" />
            Subir documento
          </Boton>
        }
      />

      {v && (
        <section className="tarjeta grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
          <Dato etiqueta="Placa" valor={v.placa} />
          <Dato etiqueta="Modelo" valor={v.modelo} />
          <Dato etiqueta="Comercial" valor={v.comercial_actual} />
          <Dato etiqueta="Color y año" valor={[v.color, v.anho].filter(Boolean).join(' · ')} />
        </section>
      )}

      <section className="tarjeta space-y-4 p-5 sm:p-6">
        <h2 className="font-titulo text-lg font-bold text-black dark:text-white">Documentos</h2>
        {!datos ? (
          <SkeletonTimeline items={3} />
        ) : (
          <ListaDocumentos
            documentos={datos.documentos}
            onVer={setViendo}
            onDescargar={(d) => accion(() => servicio.descargar(d))}
            onEliminar={setPorEliminar}
          />
        )}
      </section>

      <ModalSubirDocumento
        isOpen={subiendo}
        guardando={guardando}
        onClose={() => setSubiendo(false)}
        onGuardar={guardar}
      />
      <ModalVistaPrevia doc={viendo} obtener={(d) => servicio.archivo(d.id)} onDescargar={(d) => accion(() => servicio.descargar(d))} onClose={() => setViendo(null)} />
      <ConfirmModal
        isOpen={!!porEliminar}
        title="Eliminar documento"
        message={`Se eliminará "${porEliminar?.nombre ?? ''}" de forma definitiva.`}
        confirmText="Eliminar"
        onConfirm={eliminar}
        onCancel={() => setPorEliminar(null)}
      />
    </div>
  );
};

export default VehiculoInformacionPage;
