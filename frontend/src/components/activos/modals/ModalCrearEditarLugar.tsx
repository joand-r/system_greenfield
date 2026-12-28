import React from 'react';
import { Lugar, TipoLugar } from '@/services/activos/lugar.service';
import { VscLocation, VscClose } from 'react-icons/vsc';

import { Boton, BotonIcono } from '../../ui/Boton';

export interface DatosLugar {
  nombre: string;
  inicial: string;
  tipo: TipoLugar | '';
  zona: string;
  superficie_ha: string;
  suelo: string;
  gps_lat: string;
  gps_lng: string;
  descripcion: string;
  responsable_id: string;
}

export const datosLugarVacios: DatosLugar = {
  nombre: '',
  inicial: '',
  tipo: '',
  zona: '',
  superficie_ha: '',
  suelo: '',
  gps_lat: '',
  gps_lng: '',
  descripcion: '',
  responsable_id: '',
};

export const datosLugarAApi = (d: DatosLugar) => {
  const base = { nombre: d.nombre, inicial: d.inicial.toUpperCase(), tipo: d.tipo as TipoLugar };
  if (d.tipo !== 'CENTER') return base;
  const num = (v: string) => (v.trim() === '' ? null : Number(v));
  return {
    ...base,
    zona: d.zona.trim() || null,
    superficie_ha: num(d.superficie_ha),
    suelo: d.suelo.trim() || null,
    gps_lat: num(d.gps_lat),
    gps_lng: num(d.gps_lng),
    descripcion: d.descripcion.trim() || null,
    responsable_id: d.responsable_id ? Number(d.responsable_id) : null,
  };
};

export const lugarADatos = (l: Lugar): DatosLugar => ({
  nombre: l.nombre,
  inicial: l.inicial,
  tipo: l.tipo as TipoLugar,
  zona: l.zona || '',
  superficie_ha: l.superficie_ha != null ? String(l.superficie_ha) : '',
  suelo: l.suelo || '',
  gps_lat: l.gps_lat != null ? String(l.gps_lat) : '',
  gps_lng: l.gps_lng != null ? String(l.gps_lng) : '',
  descripcion: l.descripcion || '',
  responsable_id: l.responsable_id ? String(l.responsable_id) : '',
});

interface ModalCrearEditarLugarProps {
  isOpen: boolean;
  modoEdicion: boolean;
  lugar?: Lugar | null;
  formData: DatosLugar;
  setFormData: React.Dispatch<React.SetStateAction<DatosLugar>>;
  tiposLugar: { id: TipoLugar; nombre: string }[];
  personal?: { id: number; nombre: string }[];
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  guardando?: boolean;
}

export const ModalCrearEditarLugar: React.FC<ModalCrearEditarLugarProps> = ({
  isOpen,
  modoEdicion,
  lugar,
  formData,
  setFormData,
  tiposLugar,
  personal = [],
  onSubmit,
  onClose,
  guardando = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto font-fruitela">
      <div
        className={`relative w-full ${formData.tipo === 'CENTER' ? 'max-w-2xl' : 'max-w-md'} rounded-3xl bg-white dark:bg-gray-dark shadow-2xl border border-black/10 dark:border-white/10 overflow-hidden my-auto`}
      >
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 px-6 py-4 shrink-0 bg-gray-50/50 dark:bg-white/5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
              <VscLocation className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-black dark:text-white leading-tight">
                {modoEdicion ? `Editar Lugar ${lugar ? `[#${lugar.id}]` : ''}` : 'Registrar Nuevo Lugar'}
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {modoEdicion ? 'Modifica la ubicación física o administrativa' : 'Define una nueva ubicación física'}
              </p>
            </div>
          </div>
          <BotonIcono type="button" onClick={onClose} etiqueta="Cerrar">
            <VscClose className="h-5 w-5" />
          </BotonIcono>
        </div>

        <form onSubmit={onSubmit}>
          <div className="p-6 space-y-4 text-xs">
            <div>
              <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                Nombre del Lugar <span className="text-red-500">*</span>
              </label>
              <input
                aria-label="Nombre del Lugar"
                type="text"
                required
                placeholder="Ej: Oficina Central, Almacén Norte"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="campo"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Iniciales (3 letras) <span className="text-red-500">*</span>
                </label>
                <input
                  aria-label="Iniciales (3 letras)"
                  type="text"
                  required
                  maxLength={5}
                  placeholder="Ej: OFC"
                  value={formData.inicial}
                  onChange={(e) => setFormData({ ...formData, inicial: e.target.value.toUpperCase() })}
                  className="campo font-mono uppercase font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-black dark:text-white mb-1.5">
                  Tipo de Lugar <span className="text-red-500">*</span>
                </label>
                <select
                  aria-label="Tipo de Lugar"
                  required
                  value={formData.tipo}
                  onChange={(e) => setFormData({ ...formData, tipo: e.target.value as TipoLugar })}
                  className="campo"
                >
                  <option value="">-- Seleccionar --</option>
                  {tiposLugar.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {formData.tipo === 'CENTER' && (
              <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-purple-500/5 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                  Datos del Center
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Zona</label>
                    <input
                      aria-label="Zona"
                      type="text"
                      placeholder="Ej: Norte — San Pedro, Bolivia"
                      value={formData.zona}
                      onChange={(e) => setFormData({ ...formData, zona: e.target.value })}
                      className="campo"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Responsable</label>
                    <select
                      aria-label="Responsable"
                      value={formData.responsable_id}
                      onChange={(e) => setFormData({ ...formData, responsable_id: e.target.value })}
                      className="campo"
                    >
                      <option value="">-- Sin responsable --</option>
                      {personal.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Superficie (ha)</label>
                    <input
                      aria-label="Superficie (ha)"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Ej: 450"
                      value={formData.superficie_ha}
                      onChange={(e) => setFormData({ ...formData, superficie_ha: e.target.value })}
                      className="campo"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Tipo de suelo</label>
                    <input
                      aria-label="Tipo de suelo"
                      type="text"
                      placeholder="Ej: Franco limoso"
                      value={formData.suelo}
                      onChange={(e) => setFormData({ ...formData, suelo: e.target.value })}
                      className="campo"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Latitud (GPS)</label>
                    <input
                      aria-label="Latitud (GPS)"
                      type="number"
                      min="-90"
                      max="90"
                      step="any"
                      placeholder="Ej: -16.3421"
                      value={formData.gps_lat}
                      onChange={(e) => setFormData({ ...formData, gps_lat: e.target.value })}
                      className="campo font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Longitud (GPS)</label>
                    <input
                      aria-label="Longitud (GPS)"
                      type="number"
                      min="-180"
                      max="180"
                      step="any"
                      placeholder="Ej: -62.5873"
                      value={formData.gps_lng}
                      onChange={(e) => setFormData({ ...formData, gps_lng: e.target.value })}
                      className="campo font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-black dark:text-white mb-1.5">Descripción</label>
                  <textarea
                    aria-label="Descripción"
                    rows={2}
                    placeholder="Enfoque del center, características del lugar…"
                    value={formData.descripcion}
                    onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                    className="campo"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end items-center gap-2 border-t border-gray-200 dark:border-gray-800 px-6 py-4 text-xs bg-gray-50/50 dark:bg-white/5">
            <Boton type="button" onClick={onClose} variante="secondary">
              Cancelar
            </Boton>
            <Boton type="submit" cargando={guardando}>
              {guardando ? 'Guardando…' : modoEdicion ? 'Guardar' : 'Guardar'}
            </Boton>
          </div>
        </form>
      </div>
    </div>
  );
};
