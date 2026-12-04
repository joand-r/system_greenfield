/**
 * Documentos de Greenfield: valen para todas las camionetas y no dependen de una en particular.
 * Son archivos de la carpeta public/documentos; para publicar una revisión nueva basta con reemplazar el PDF.
 */
export interface DocumentoGreenfield {
  codigo: string;
  nombre: string;
  descripcion: string;
  archivo: string;
}

export const POLITICA_VEHICULOS: DocumentoGreenfield = {
  codigo: 'POL-06',
  nombre: 'Uso y Gestión de Vehículos',
  descripcion: 'La política que cada colaborador declara haber leído y aceptado al firmar su acta de entrega.',
  archivo: '/documentos/POL-06-Uso-y-Gestion-de-Vehiculos.pdf',
};

export const DOCUMENTOS_GREENFIELD: DocumentoGreenfield[] = [POLITICA_VEHICULOS];
