import React from 'react';
import { VscWarning, VscInfo } from 'react-icons/vsc';
import { Boton } from '../Boton';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'danger' | 'primary' | 'warning';
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  const variantBoton = { danger: 'danger', primary: 'primary', warning: 'aviso' } as const;

  const variantIcons = {
    danger: (
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
        <VscWarning className="h-6 w-6 text-red-600 dark:text-red-400" />
      </div>
    ),
    primary: (
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
        <VscInfo className="h-6 w-6 text-blue-600 dark:text-blue-400" />
      </div>
    ),
    warning: (
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900/30">
        <VscWarning className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
      </div>
    ),
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 font-fruitela">
      <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-gray-dark shadow-2xl border border-black/5 dark:border-white/10">
        <div className="px-6 py-6">
          {variantIcons[confirmVariant]}
          <div className="mt-4 text-center">
            <h3 className="text-xl font-bold text-black dark:text-white mb-2">
              {title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {message}
            </p>
          </div>
        </div>
        <div className="flex gap-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 px-6 py-4 rounded-b-2xl">
          <Boton
            onClick={onCancel}
            variante="secondary" tamano="lg" className="flex-1"
          >
            {cancelText}
          </Boton>
          <Boton onClick={onConfirm} variante={variantBoton[confirmVariant]} tamano="lg" className="flex-1">
            {confirmText}
          </Boton>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
