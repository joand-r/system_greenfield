import React from 'react';
import { VscInfo, VscWarning, VscShield } from 'react-icons/vsc';
import { Boton } from '../Boton';

interface InfoModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  icon?: 'info' | 'warning' | 'shield';
  onClose: () => void;
}

const InfoModal: React.FC<InfoModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = 'Entendido',
  icon = 'info',
  onClose,
}) => {
  if (!isOpen) return null;

  const icons = {
    info: (
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
        <VscInfo className="h-10 w-10 text-blue-600 dark:text-blue-400" />
      </div>
    ),
    warning: (
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
        <VscWarning className="h-10 w-10 text-amber-600 dark:text-amber-400" />
      </div>
    ),
    shield: (
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900/30">
        <VscShield className="h-10 w-10 text-purple-600 dark:text-purple-400" />
      </div>
    ),
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 font-fruitela">
      <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-gray-dark shadow-2xl border border-black/5 dark:border-white/10">
        <div className="px-6 py-8">
          {icons[icon]}
          <div className="mt-5 text-center">
            <h3 className="text-2xl font-bold text-black dark:text-white mb-3">
              {title}
            </h3>
            <p className="text-base text-gray-500 dark:text-gray-400 leading-relaxed">
              {message}
            </p>
          </div>
        </div>
        <div className="flex gap-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 px-6 py-4 rounded-b-2xl">
          <Boton
            onClick={onClose}
            tamano="lg" className="flex-1"
          >
            {confirmText}
          </Boton>
        </div>
      </div>
    </div>
  );
};

export default InfoModal;
