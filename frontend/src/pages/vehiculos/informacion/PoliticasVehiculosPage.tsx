import React, { useEffect } from 'react';
import { VscFilePdf, VscCloudDownload } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { POLITICA_VEHICULOS } from '../../../components/vehiculos/informacion';

/** Política de uso y gestión de vehículos: solo se lee y se descarga, no maneja parámetros */
export const PoliticasVehiculosPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Políticas de vehículos | Control Vehicular';
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscFilePdf}
        titulo="Políticas de vehículos"
        descripcion={`${POLITICA_VEHICULOS.codigo} · ${POLITICA_VEHICULOS.nombre}`}
        regresarA="/admin/panel/vehiculos/control"
        acciones={
          <a href={POLITICA_VEHICULOS.archivo} download={`${POLITICA_VEHICULOS.codigo} ${POLITICA_VEHICULOS.nombre}.pdf`} className="btn btn-md btn-primary">
            <VscCloudDownload className="h-4 w-4" />
            Descargar PDF
          </a>
        }
      />

      <p className="text-xs text-body-color dark:text-body-color-dark">
        Es la política que cada colaborador declara haber leído y aceptado al firmar su acta de entrega de vehículo.
      </p>

      <section className="tarjeta overflow-hidden p-0">
        <iframe title={`${POLITICA_VEHICULOS.codigo} ${POLITICA_VEHICULOS.nombre}`} src={`${POLITICA_VEHICULOS.archivo}#view=FitH`} className="h-[78vh] w-full bg-white" />
      </section>
    </div>
  );
};

export default PoliticasVehiculosPage;
