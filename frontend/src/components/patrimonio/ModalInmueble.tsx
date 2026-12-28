import React, { useState } from 'react';
import { VscHome, VscCloudUpload, VscTrash } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { Boton } from '../ui/Boton';
import { CampoFormulario } from '../ui/CampoFormulario';
import { FotoInmueble } from './Comunes';
import type { Inmueble } from './datos';

export const ModalInmueble: React.FC<{
  siguienteId: number;
  onClose: () => void;
  onAgregar: (i: Inmueble) => void;
}> = ({ siguienteId, onClose, onAgregar }) => {
  const [f, setF] = useState({ nombre: '', ubicacion: '', superficie: '', foto: false });
  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.nombre.trim()) return;
    onAgregar({
      id: siguienteId,
      codigo: `INM-${String(siguienteId).padStart(3, '0')}`,
      nombre: f.nombre.trim(),
      ubicacion: f.ubicacion || '—',
      superficie: f.superficie || '—',
      foto: f.foto,
    });
  };
  return (
    <ModalBase
      isOpen
      titulo="Agregar inmueble o lote"
      subtitulo="Queda disponible para todos los avalúos"
      icono={VscHome}
      onClose={onClose}
      onSubmit={enviar}
      pie={
        <>
          <Boton type="button" variante="secondary" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit">Guardar</Boton>
        </>
      }
    >
      <CampoFormulario etiqueta="Nombre" requerido>
        <input
          className="campo"
          autoFocus
          value={f.nombre}
          onChange={(e) => setF({ ...f, nombre: e.target.value })}
          placeholder="Ej: Lote 7 · Sector C"
        />
      </CampoFormulario>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario etiqueta="Ubicación">
          <input
            className="campo"
            value={f.ubicacion}
            onChange={(e) => setF({ ...f, ubicacion: e.target.value })}
            placeholder="Zona, municipio o propiedad"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Superficie">
          <input
            className="campo"
            value={f.superficie}
            onChange={(e) => setF({ ...f, superficie: e.target.value })}
            placeholder="Ej: 35 ha o 240 m²"
          />
        </CampoFormulario>
      </div>
      <CampoFormulario etiqueta="Foto" ayuda="JPG o PNG. En esta vista solo se muestra un recuadro de ejemplo.">
        {f.foto ? (
          <div className="space-y-2">
            <FotoInmueble inmueble={{ id: siguienteId, nombre: f.nombre || 'Inmueble', foto: true }} tam="lg" />
            <Boton
              type="button"
              tamano="sm"
              variante="secondary"
              icono={VscTrash}
              onClick={() => setF({ ...f, foto: false })}
            >
              Quitar foto
            </Boton>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setF({ ...f, foto: true })}
            className="flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-stroke p-6 text-center transition-colors hover:border-primary hover:bg-primary/5 dark:border-stroke-dark dark:hover:border-emerald-400"
          >
            <VscCloudUpload className="h-7 w-7 text-primary dark:text-white" />
            <span className="text-xs font-bold text-black dark:text-white">Elegir foto</span>
          </button>
        )}
      </CampoFormulario>
    </ModalBase>
  );
};
