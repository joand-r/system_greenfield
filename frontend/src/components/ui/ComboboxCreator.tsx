import { useState, useRef, useEffect } from 'react';
import { lugarService, TipoLugar, getNombreTipoLugar } from '@/services/activos/lugar.service';
import { marcaService } from '@/services/activos/marca.service';
import { proveedorService } from '@/services/activos/proveedor.service';
import { VscChevronDown, VscAdd } from 'react-icons/vsc';

import { Boton } from './Boton';
import { BotonTarjeta } from './Controles';

interface OptionItem {
  id: number;
  nombre: string;
  inicial?: string;
}

interface ComboboxCreatorProps {
  label: string;
  placeholder: string;
  value: string | number;
  options: OptionItem[];
  type: 'lugar' | 'marca' | 'proveedor';
  required?: boolean;
  onChange: (value: string) => void;
  onCreated: () => Promise<void>;
}

export default function ComboboxCreator({
  label,
  placeholder,
  value,
  options,
  type,
  required = false,
  onChange,
  onCreated,
}: ComboboxCreatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [nombreNuevo, setNombreNuevo] = useState('');
  const [creando, setCreando] = useState(false);
  const [lugarTipo, setLugarTipo] = useState<TipoLugar>('ALMACEN');
  const [lugarInicial, setLugarInicial] = useState('');
  const [proveedorNit, setProveedorNit] = useState('');

  useEffect(() => {
    if (type === 'lugar' && nombreNuevo) {
      const parts = nombreNuevo.trim().split(/\s+/);
      let initials = '';
      if (parts.length >= 2) {
        initials = parts
          .map((p) => p[0])
          .join('')
          .toUpperCase();
      } else {
        initials = nombreNuevo.substring(0, 3).toUpperCase();
      }
      setLugarInicial(initials.substring(0, 5));
    }
  }, [nombreNuevo, type]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => opt.id.toString() === value?.toString());

  const filteredOptions = options.filter((opt) => opt.nombre.toLowerCase().includes(search.toLowerCase()));

  const handleSelect = (id: number) => {
    onChange(id.toString());
    setIsOpen(false);
    setSearch('');
  };

  const handleOpenCreateModal = () => {
    setNombreNuevo(search);
    setIsOpen(false);
    setShowCreateModal(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleCreateSubmit(e);
    }
  };

  const handleCreateSubmit = async (e?: React.FormEvent | React.KeyboardEvent | React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!nombreNuevo.trim()) return;

    setCreando(true);
    try {
      let newItemId = '';

      if (type === 'lugar') {
        const created = await lugarService.create({
          nombre: nombreNuevo.trim(),
          tipo: lugarTipo,
          inicial: lugarInicial.trim() || 'LOC',
        });
        newItemId = created.id.toString();
      } else if (type === 'marca') {
        const created = await marcaService.create({
          nombre: nombreNuevo.trim(),
        });
        newItemId = created.id.toString();
      } else if (type === 'proveedor') {
        const created = await proveedorService.create({
          nombre: nombreNuevo.trim(),
          nit: proveedorNit.trim() || '0',
        });
        newItemId = created.id.toString();
      }

      await onCreated();
      onChange(newItemId);
      setShowCreateModal(false);
      setNombreNuevo('');
      setLugarInicial('');
      setProveedorNit('');
    } catch (error) {
      console.error('Error al crear item en combobox:', error);
      alert('Ocurrió un error al crear. Por favor intenta de nuevo.');
    } finally {
      setCreando(false);
    }
  };

  return (
    <div className="relative font-fruitela" ref={containerRef}>
      <label className="mb-1.5 block text-xs font-bold text-dark dark:text-white">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <div
        role="combobox"
        tabIndex={0}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault();
            setIsOpen(true);
          } else if (e.key === 'Escape' && isOpen) {
            e.stopPropagation();
            setIsOpen(false);
          }
        }}
        className="w-full text-xs rounded-xl border border-black/10 dark:border-white/10 bg-gray-50/50 dark:bg-gray-dark/50 py-2.5 px-4 text-black dark:text-white outline-none focus:border-primary transition-all flex items-center justify-between cursor-pointer select-none"
      >
        <span className={selectedOption ? 'text-black dark:text-white font-medium' : 'text-gray-400 font-medium'}>
          {selectedOption ? selectedOption.nombre : placeholder}
        </span>
        <VscChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-[100] mt-1.5 w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white/95 dark:bg-gray-dark/95 backdrop-blur-md shadow-xl p-2.5 space-y-1">
          <input
            aria-label={`Buscar ${type}...`}
            type="text"
            placeholder={`Buscar ${type}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="campo mb-2"
            autoFocus
          />

          <div className="max-h-48 overflow-y-auto space-y-0.5" role="listbox" aria-label={label}>
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <div
                  key={opt.id}
                  role="option"
                  tabIndex={0}
                  aria-selected={opt.id.toString() === value?.toString()}
                  onClick={() => handleSelect(opt.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelect(opt.id);
                    }
                  }}
                  className={`w-full text-left text-xs rounded-xl px-3 py-2 transition-all cursor-pointer ${
                    opt.id.toString() === value?.toString()
                      ? 'bg-primary/20 text-primary dark:text-emerald-400 font-bold'
                      : 'text-black dark:text-white hover:bg-primary/5 dark:hover:bg-primary/10'
                  }`}
                >
                  {opt.nombre} {opt.inicial ? `(${opt.inicial})` : ''}
                </div>
              ))
            ) : (
              <div className="text-xs text-gray-400 dark:text-gray-500 py-2 text-center">
                No se encontraron resultados
              </div>
            )}
          </div>

          {search.trim().length > 0 && (
            <div className="border-t border-black/5 dark:border-white/5 pt-1.5 mt-1">
              <BotonTarjeta
                variante="fila"
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-primary dark:text-emerald-400"
                type="button"
                onClick={handleOpenCreateModal}
              >
                <VscAdd className="w-4 h-4" />
                Crear "{search}"
              </BotonTarjeta>
            </div>
          )}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-black/5 dark:border-white/10 bg-white dark:bg-gray-dark shadow-2xl p-6 relative">
            <h3 className="text-sm font-bold text-black dark:text-white mb-4 uppercase tracking-wider">
              Registrar {type}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Nombre
                </label>
                <input
                  aria-label="Nombre"
                  type="text"
                  value={nombreNuevo}
                  onChange={(e) => setNombreNuevo(e.target.value)}
                  required
                  onKeyDown={handleKeyDown}
                  className="campo"
                />
              </div>

              {type === 'lugar' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Sigla/Inicial
                    </label>
                    <input
                      aria-label="Sigla/Inicial"
                      type="text"
                      value={lugarInicial}
                      onChange={(e) => setLugarInicial(e.target.value.toUpperCase())}
                      required
                      maxLength={5}
                      onKeyDown={handleKeyDown}
                      className="campo"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Tipo
                    </label>
                    <select
                      aria-label="Tipo"
                      value={lugarTipo}
                      onChange={(e) => setLugarTipo(e.target.value as TipoLugar)}
                      className="campo"
                    >
                      <option value="ALMACEN">{getNombreTipoLugar('ALMACEN')}</option>
                      <option value="VIVIENDA">{getNombreTipoLugar('VIVIENDA')}</option>
                      <option value="OFICINA">{getNombreTipoLugar('OFICINA')}</option>
                      <option value="CENTER">{getNombreTipoLugar('CENTER')}</option>
                      <option value="PROPIEDAD">{getNombreTipoLugar('PROPIEDAD')}</option>
                    </select>
                  </div>
                </div>
              )}

              {type === 'proveedor' && (
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    NIT/RUC
                  </label>
                  <input
                    aria-label="NIT/RUC"
                    type="text"
                    value={proveedorNit}
                    onChange={(e) => setProveedorNit(e.target.value)}
                    required
                    placeholder="Ej: 20601234567"
                    onKeyDown={handleKeyDown}
                    className="campo"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Boton type="button" onClick={() => setShowCreateModal(false)} variante="secondary">
                  Cancelar
                </Boton>
                <Boton type="button" onClick={() => handleCreateSubmit()} cargando={creando}>
                  {creando ? 'Guardando...' : 'Crear'}
                </Boton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
