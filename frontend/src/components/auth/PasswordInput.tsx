import React, { useState } from 'react';
import { VscEye, VscEyeClosed } from 'react-icons/vsc';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>;

/** Campo de contraseña con botón para mostrar u ocultar */
export const PasswordInput: React.FC<Props> = ({ className = '', ...props }) => {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={ver ? 'text' : 'password'} className={`${className} pr-12`} />
      <button
        type="button"
        onClick={() => setVer((v) => !v)}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-body-color transition-colors hover:text-black dark:text-body-color-dark dark:hover:text-white"
        aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      >
        {ver ? <VscEyeClosed className="h-5 w-5" /> : <VscEye className="h-5 w-5" />}
      </button>
    </div>
  );
};
