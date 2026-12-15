import React from 'react';
import { useToast, Toast as ToastType } from '@/contexts/ToastContext';
import { VscCheck, VscWarning, VscError, VscInfo, VscClose } from 'react-icons/vsc';

const ToastItem: React.FC<{ toast: ToastType }> = ({ toast }) => {
  const { removeToast } = useToast();

  const icons = {
    success: <VscCheck className="h-5 w-5" />,
    error: <VscError className="h-5 w-5" />,
    warning: <VscWarning className="h-5 w-5" />,
    info: <VscInfo className="h-5 w-5" />,
  };

  const themeClasses = {
    success: 'bg-green-50/90 dark:bg-green-950/40 border-green-200 dark:border-green-800 text-green-900 dark:text-green-100 shadow-green-100/10 dark:shadow-none',
    error: 'bg-red-50/90 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100 shadow-red-100/10 dark:shadow-none',
    warning: 'bg-yellow-50/90 dark:bg-yellow-950/40 border-yellow-200 dark:border-yellow-800 text-yellow-900 dark:text-yellow-100 shadow-yellow-100/10 dark:shadow-none',
    info: 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100 shadow-blue-100/10 dark:shadow-none',
  };

  const iconContainerClasses = {
    success: 'bg-green-500 text-white',
    error: 'bg-red-500 text-white',
    warning: 'bg-yellow-500 text-white',
    info: 'bg-blue-500 text-white',
  };

  const progressBarClasses = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
    info: 'bg-blue-500',
  };

  const duration = toast.duration || 5000;

  return (
    <div 
      className={`relative font-fruitela flex items-start gap-4 rounded-xl border ${themeClasses[toast.type]} pl-4 pr-5 py-4 shadow-xl backdrop-blur-md transition-all duration-300 max-w-sm overflow-hidden`}
    >
      <div className={`flex-shrink-0 flex h-8 w-8 items-center justify-center rounded-full ${iconContainerClasses[toast.type]} shadow-sm`}>
        {icons[toast.type]}
      </div>
      
      <div className="flex-1 min-w-0 pr-2 self-center">
        <h5 className="font-bold text-xs leading-snug">{toast.title}</h5>
        {toast.message && <p className="text-[11px] opacity-80 mt-0.5">{toast.message}</p>}
      </div>

      <button
        onClick={() => removeToast(toast.id)}
        className="flex-shrink-0 text-gray-400 hover:text-black dark:text-gray-400 dark:hover:text-white opacity-60 hover:opacity-100 transition-all rounded p-0.5"
      >
        <VscClose className="h-4 w-4" />
      </button>

      {duration > 0 && (
        <div className="absolute bottom-0 left-0 w-full h-[3px] bg-black/5 dark:bg-white/5">
          <div 
            style={{ animationDuration: `${duration}ms` }}
            className={`h-full ${progressBarClasses[toast.type]} animate-toastProgress`} 
          />
        </div>
      )}
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts } = useToast();

  return (
    <div className="fixed top-24 right-6 z-[2000000] flex flex-col gap-4 max-w-sm">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
};

export default ToastContainer;
