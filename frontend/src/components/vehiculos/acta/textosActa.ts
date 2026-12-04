/**
 * Textos oficiales del Acta de Entrega de Vehículo — formato AC-ADM-01, revisión 0 (emisión 06-02-2026).
 * Son los del documento de la empresa: se copian tal cual. Si cambia el formato, se cambian aquí y en la revisión.
 */
export const FORMATO_ACTA = {
  codigo: 'AC-ADM-01',
  revision: 0,
  emision: '06-02-2026',
  empresa: 'GREENFIELD',
  empresaLegal: 'GREENFIELD S.R.L.',
  titulo: 'ENTREGA DE VEHÍCULO GREENFIELD',
  firmante: { nombre: 'Luis Fernando Arias', cargo: 'Gerente Administrativo y Financiero' },
  /** El límite operativo es el 90 % de la capacidad máxima */
  limiteOperativo: 0.9,
  pie: 'Este documento es propiedad de GREENFIELD S.R.L. El mismo no podrá ser copiado ni distribuido sin una autorización formal.',
} as const;

export const TEXTO_CUSTODIA = 'EL COLABORADOR asume la custodia y reposición de los elementos entregados.';
export const TEXTO_CONDICIONES = 'EL COLABORADOR declara haber recibido el vehículo:';

export const CONDICIONES = [
  { clave: 'cond_funcionamiento', texto: 'En condiciones adecuadas de funcionamiento' },
  { clave: 'cond_sin_danos', texto: 'Sin daños visibles' },
  { clave: 'cond_fotos', texto: 'Con registro fotográfico adjunto' },
] as const;

export interface SeccionActa {
  titulo: string;
  intro?: string;
  /** Viñetas; la capacidad de carga se completa según el vehículo */
  items?: string[];
  parrafos?: string[];
}

/** Secciones 4 a 9 (la 4 lleva la capacidad del vehículo: ver `seccionCarga`) */
export const seccionCarga = (capacidadKg: number): SeccionActa => {
  const limite = Math.round(capacidadKg * FORMATO_ACTA.limiteOperativo);
  const kg = (n: number) => `${n.toLocaleString('es-BO').replace(/ /g, '')} Kg`;
  return {
    titulo: '4. CAPACIDAD DE CARGA',
    intro: 'EL COLABORADOR declara conocer que:',
    items: [
      `Capacidad máxima del vehículo: ${kg(capacidadKg)}`,
      `Límite operativo permitido: ${kg(limite)} (90%)`,
      'La densidad de los productos debe ser considerada al cargar el vehículo.',
    ],
    parrafos: ['El sobrepeso o mala distribición constituye mal uso del vehículo.'],
  };
};

export const SECCIONES_FIJAS: SeccionActa[] = [
  {
    titulo: '5. MANTENIMIENTO PREVENTIVO',
    intro: 'EL COLABORADOR declara conocer y aceptar que:',
    items: [
      'El vehículo está sujeto a un plan de mantenimiento preventivo obligatorio.',
      'Debe solicitar oportunamente los mantenimientos segun kilometraje.',
      'La omisión o retraso injustificado que derive en daños generará responsabilidad económica.',
    ],
  },
  {
    titulo: '6. GESTIÓN TÉCNICA Y VIDA UTIL',
    parrafos: ['EL COLABORADOR acepta que la conducción será evaluada mediante el desgaste mecánico real, conforme a la Tabla Técnica de Vida Útil Mínima (Anexo l).'],
  },
  {
    titulo: '7. INSPECCIONES Y RESPONSABILIDAD',
    parrafos: ['Daños no reportados, sobrecarga, negligencia o faltantes de herramientas serán asumidos económicamente por el EL COLABORADOR.'],
  },
  {
    titulo: '8. MALTRATO INTENCIONAL (FALTA GRAVE)',
    parrafos: [
      'EL COLABORADOR declara conocer que el maltrato intencional del vehículo, debidamente comprobado mediante informes técnicos, constituye falta grave y podrá dar lugar al despedido justificado, conforme a la Ley General del Trabajo, sin perjuicio de la responsabilidad económica por los daños ocasionados.',
    ],
  },
  {
    titulo: '9. ACEPTACIÓN',
    parrafos: [
      'EL COLABORADOR declara haber leído, comprendido y aceptado la Politica Formal de Uso y Gestión de Vehículos de GREENFIELD, así como las condiciones de la presente Acta.',
    ],
  },
];
