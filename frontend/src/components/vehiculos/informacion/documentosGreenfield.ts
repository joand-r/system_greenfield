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
