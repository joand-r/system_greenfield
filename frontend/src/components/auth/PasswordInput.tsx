import React, { useState } from 'react';
import { VscEye, VscEyeClosed } from 'react-icons/vsc';
import { BotonIcono } from '../ui/Boton';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>;

/** Campo de contraseña con botón para mostrar u ocultar */
export const PasswordInput: React.FC<Props> = ({ className = '', ...props }) => {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={ver ? 'text' : 'password'} className={`${className} pr-12`} />
      <BotonIcono etiqueta={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-3 top-1/2 -translate-y-1/2"
        type="button"
        onClick={() => setVer((v) => !v)}
      >
        {ver ? <VscEyeClosed className="h-5 w-5" /> : <VscEye className="h-5 w-5" />}
      </BotonIcono>
    </div>
  );
};
