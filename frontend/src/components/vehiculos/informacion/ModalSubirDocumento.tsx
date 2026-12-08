import React, { useEffect, useRef, useState } from 'react';
import { VscCloudUpload, VscFilePdf } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { MAX_MB_PDF, MAX_MB_SUBIDA, tamanoLegible } from './types';
import type { SubirDocumento } from './types';

interface Props {
  isOpen: boolean;
  guardando: boolean;
  onClose: () => void;
  onGuardar: (d: SubirDocumento) => void;
}

/** Subir un PDF: nombre y archivo */
export const ModalSubirDocumento: React.FC<Props> = ({ isOpen, guardando, onClose, onGuardar }) => {
  const entrada = useRef<HTMLInputElement>(null);
  const [nombre, setNombre] = useState('');
  const [archivo, setArchivo] = useState<File | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setNombre('');
    setArchivo(null);
    setErrores({});
  }, [isOpen]);

  const elegirArchivo = (f?: File) => {
    if (!f) return;
    if (!(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) return setErrores((e) => ({ ...e, archivo: 'Solo se aceptan archivos PDF' }));
    if (f.size > MAX_MB_SUBIDA * 1024 * 1024) return setErrores((e) => ({ ...e, archivo: `El PDF pesa más de ${MAX_MB_SUBIDA} MB` }));
    setErrores((e) => ({ ...e, archivo: '' }));
    setArchivo(f);
    // El nombre sugerido es el del archivo, sin la extensión
    setNombre((n) => n || f.name.replace(/\.pdf$/i, '').slice(0, 120));
  };

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!archivo) err.archivo = 'Adjunta el PDF';
    if (!nombre.trim()) err.nombre = 'Escribe un nombre';
    setErrores(err);
    if (Object.keys(err).length || !archivo) return;
    onGuardar({ nombre: nombre.trim(), archivo });
  };

  return (
    <ModalBase
      isOpen={isOpen}
      titulo="Subir documento"
      subtitulo={`Solo PDF. Se optimiza al guardar; si pasa de ${MAX_MB_PDF} MB se aligeran un poco sus imágenes`}
      icono={VscCloudUpload}
      onClose={guardando ? () => undefined : onClose}
      onSubmit={enviar}
      pie={
        <>
          <button type="button" onClick={onClose} disabled={guardando} className="btn btn-md btn-secondary">
            Cancelar
          </button>
          <button type="submit" disabled={guardando} className="btn btn-md btn-primary">
            {guardando ? 'Subiendo...' : 'Guardar'}
          </button>
        </>
      }
    >
      <CampoFormulario etiqueta="Archivo PDF" requerido error={errores.archivo}>
        <input ref={entrada} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => elegirArchivo(e.target.files?.[0])} />
        <button type="button" onClick={() => entrada.current?.click()} className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-stroke p-4 text-left transition-colors hover:border-primary/50 dark:border-stroke-dark">
          <VscFilePdf className="h-6 w-6 shrink-0 text-primary dark:text-white/70" />
          <span className="min-w-0">
            <span className="block truncate text-xs font-bold text-black dark:text-white">{archivo ? archivo.name : 'Elegir el PDF'}</span>
            <span className="block text-[11px] text-body-color dark:text-body-color-dark">{archivo ? tamanoLegible(archivo.size) : 'Haz clic para buscarlo en tu equipo'}</span>
          </span>
        </button>
      </CampoFormulario>
      <CampoFormulario etiqueta="Nombre del documento" requerido error={errores.nombre}>
        <input className="campo" value={nombre} maxLength={120} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: SOAT 2026" />
      </CampoFormulario>
    </ModalBase>
  );
};
