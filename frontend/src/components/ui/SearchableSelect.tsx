import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { VscChevronDown, VscSearch } from 'react-icons/vsc';
import { BotonLibre } from './Controles';

interface OptionItem {
  id: string | number;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  label?: string;
  placeholder: string;
  value: string | number;
  options: OptionItem[];
  required?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
  className?: string;
}

export default function SearchableSelect({
  label,
  placeholder,
  value,
  options,
  required = false,
  disabled = false,
  onChange,
  className = '',
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number } | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const t = event.target as Node;
      if (containerRef.current?.contains(t) || listaRef.current?.contains(t)) return;
      setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const ALTO_LISTA = 260;
    const calcular = () => {
      const r = containerRef.current?.getBoundingClientRect();
      if (!r) return;
      const abajo = window.innerHeight - r.bottom;
      const arriba = abajo < ALTO_LISTA && r.top > abajo;
      setPos(
        arriba
          ? { left: r.left, width: r.width, bottom: window.innerHeight - r.top + 6 }
          : { left: r.left, width: r.width, top: r.bottom + 6 },
      );
    };
    calcular();
    window.addEventListener('resize', calcular);
    window.addEventListener('scroll', calcular, true);
    return () => {
      window.removeEventListener('resize', calcular);
      window.removeEventListener('scroll', calcular, true);
    };
  }, [isOpen]);

  const selectedOption = options.find((opt) => opt.id.toString() === value?.toString());

  const filteredOptions = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(search.toLowerCase()) ||
      (opt.sublabel && opt.sublabel.toLowerCase().includes(search.toLowerCase())),
  );

  const handleSelect = (id: string | number) => {
    onChange(id.toString());
    setIsOpen(false);
    setSearch('');
  };

  return (
    <div className={`relative font-fruitela ${className}`} ref={containerRef}>
      {label && (
        <div className="mb-2 block text-xs font-bold text-dark dark:text-white">
          {label} {required && <span className="text-red-500">*</span>}
        </div>
      )}

      <BotonLibre
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left text-xs rounded-xl border border-black/10 dark:border-white/10 bg-gray-50/50 dark:bg-gray-dark/50 py-2.5 px-4 text-black dark:text-white outline-none focus:border-primary transition-all flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className={selectedOption ? 'text-black dark:text-white font-medium' : 'text-gray-500 font-medium'}>
          {selectedOption
            ? `${selectedOption.sublabel ? `${selectedOption.sublabel} — ` : ''}${selectedOption.label}`
            : placeholder}
        </span>
        <VscChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </BotonLibre>

      {isOpen &&
        pos &&
        createPortal(
          <div
            ref={listaRef}
            style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
            className="font-fruitela z-[100000] rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-gray-dark shadow-xl backdrop-blur-md overflow-hidden"
          >
            <div className="p-2 border-b border-black/5 dark:border-white/5">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500">
                  <VscSearch className="w-3.5 h-3.5" />
                </span>
                <input
                  aria-label="Buscar..."
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar..."
                  className="w-full text-xs rounded-lg border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-gray-800/50 py-1.5 pl-8 pr-3 text-black dark:text-white outline-none focus:border-primary transition-all"
                />
              </div>
            </div>

            <ul className="max-h-48 overflow-y-auto py-1">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((opt) => (
                  <li key={opt.id}>
                    <BotonLibre
                      type="button"
                      onClick={() => handleSelect(opt.id)}
                      className={`w-full text-left px-4 py-2 text-xs transition-colors hover:bg-primary/5 hover:text-primary dark:hover:bg-primary/10 flex flex-col ${
                        value?.toString() === opt.id.toString()
                          ? 'bg-primary/10 text-primary dark:bg-primary/20 font-bold'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {opt.sublabel && (
                        <span className="text-[10px] text-gray-500 dark:text-gray-500 font-mono mt-0.5">
                          {opt.sublabel}
                        </span>
                      )}
                    </BotonLibre>
                  </li>
                ))
              ) : (
                <li className="px-4 py-3 text-xs text-gray-500 dark:text-gray-500 italic text-center">
                  No se encontraron resultados
                </li>
              )}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
}
