import React from 'react';

interface Props {
  /** "claro": texto y logo blancos (sobre video/foto). "oscuro": logo y texto negros (sobre fondo claro, con modo oscuro automático). */
  tono?: 'claro' | 'oscuro';
  /** Tamaño: "grande" para la portada, "pequeno" para encabezados */
  tamano?: 'grande' | 'pequeno';
}

const TAM = {
  grande: {
    gap: 'gap-3 sm:gap-6',
    logo: 'h-16 w-16 sm:h-24 sm:w-24 lg:h-[104px] lg:w-[104px]',
    linea1: 'text-xs sm:text-xl lg:text-[27px]',
    linea2: 'text-[17px] sm:text-3xl lg:text-[39px]',
  },
  pequeno: { gap: 'gap-3', logo: 'h-11 w-11', linea1: 'text-[10px]', linea2: 'text-sm', },
} as const;

/** Logo + barra vertical + lema "GUIADOS POR EL CONOCIMIENTO" (Twentieth Century Pro: Medium y Bold). */
export const MarcaGreenfield: React.FC<Props> = ({ tono = 'claro', tamano = 'grande' }) => {
  const t = TAM[tamano];
  const claro = tono === 'claro';
  return (
    <div className={`flex items-center font-titulo ${t.gap}`}>
      {claro ? (
        <img src="/images/logo/greenfield-blanco.png" alt="Logo" className={`shrink-0 object-contain ${t.logo}`} />
      ) : (
        <>
          <img src="/images/logo/greenfield-negro.png" alt="Logo" className={`shrink-0 object-contain dark:hidden ${t.logo}`} />
          <img src="/images/logo/greenfield-blanco.png" alt="Logo" className={`hidden shrink-0 object-contain dark:block ${t.logo}`} />
        </>
      )}
      <span className={`w-[3px] self-stretch rounded-full ${claro ? 'bg-white' : 'bg-black dark:bg-white'}`} aria-hidden="true" />
      <div className={`min-w-0 uppercase leading-tight ${claro ? 'text-white' : 'text-black dark:text-white'}`}>
        <p className={`font-medium tracking-wide ${t.linea1}`}>Guiados por</p>
        <p className={`font-bold tracking-wide ${t.linea2}`}>El conocimiento</p>
      </div>
    </div>
  );
};
