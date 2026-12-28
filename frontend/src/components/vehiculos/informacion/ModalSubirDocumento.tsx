import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VscAdd, VscArrowDown, VscArrowUp, VscClose, VscCloudUpload, VscFileMedia, VscFilePdf } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { MAX_FOTOS, MAX_MB_FOTO, MAX_MB_PDF, MAX_MB_SUBIDA, tamanoLegible } from './types';
import type { SubirDocumento, SubirFotos } from './types';

import { Boton, BotonIcono } from '../../ui/Boton';
import { BotonLibre } from '../../ui/Controles';

interface Props {
  isOpen: boolean;
  guardando: boolean;
  onClose: () => void;
  onGuardar: (d: SubirDocumento | SubirFotos) => void;
}

const esPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const esFoto = (f: File) => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);
const sinExtension = (n: string) => n.replace(/\.[a-z0-9]{2,5}$/i, '').slice(0, 120);

export const ModalSubirDocumento: React.FC<Props> = ({ isOpen, guardando, onClose, onGuardar }) => {
  const entrada = useRef<HTMLInputElement>(null);
  const [nombre, setNombre] = useState('');
  const [pdf, setPdf] = useState<File | null>(null);
  const [fotos, setFotos] = useState<File[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setNombre('');
    setPdf(null);
    setFotos([]);
    setErrores({});
  }, [isOpen]);

  const miniaturas = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos]);
  useEffect(() => () => miniaturas.forEach((u) => URL.revokeObjectURL(u)), [miniaturas]);

  const fallo = (msg: string) => setErrores((e) => ({ ...e, archivo: msg }));

  const elegir = (lista: FileList | null) => {
    const archivos = Array.from(lista || []);
    if (entrada.current) entrada.current.value = '';
    if (!archivos.length) return;

    if (archivos.some(esPdf)) {
      if (archivos.length > 1 || fotos.length) return fallo('Un PDF se sube solo, sin mezclarlo con fotos');
      const f = archivos[0];
      if (f.size > MAX_MB_SUBIDA * 1024 * 1024) return fallo(`El PDF pesa más de ${MAX_MB_SUBIDA} MB`);
      setErrores((e) => ({ ...e, archivo: '' }));
      setPdf(f);
      setNombre((n) => n || sinExtension(f.name));
      return;
    }

    const mala = archivos.find((f) => !esFoto(f));
    if (mala) return fallo(`"${mala.name}" no es PDF, JPG, PNG ni WebP. Si es del iPhone (HEIC), guárdala como JPG.`);
    const grande = archivos.find((f) => f.size > MAX_MB_FOTO * 1024 * 1024);
    if (grande) return fallo(`"${grande.name}" pesa más de ${MAX_MB_FOTO} MB`);
    const total = [...(pdf ? [] : fotos), ...archivos];
    if (total.length > MAX_FOTOS) return fallo(`Máximo ${MAX_FOTOS} fotos por documento`);
    setErrores((e) => ({ ...e, archivo: '' }));
    setPdf(null);
    setFotos(total);
    setNombre((n) => n || sinExtension(archivos[0].name));
  };

  const mover = (i: number, d: -1 | 1) =>
    setFotos((lista) => {
      const j = i + d;
      if (j < 0 || j >= lista.length) return lista;
      const copia = [...lista];
      [copia[i], copia[j]] = [copia[j], copia[i]];
      return copia;
    });

  const quitar = (i: number) => setFotos((lista) => lista.filter((_, k) => k !== i));

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!pdf && !fotos.length) err.archivo = 'Adjunta un PDF o al menos una foto';
    if (!nombre.trim()) err.nombre = 'Escribe un nombre';
    setErrores(err);
    if (Object.keys(err).length) return;
    if (pdf) onGuardar({ nombre: nombre.trim(), archivo: pdf });
    else onGuardar({ nombre: nombre.trim(), fotos });
  };

  return (
    <ModalBase
      isOpen={isOpen}
      titulo="Subir documento"
      subtitulo="Un PDF, o fotos que se juntan en un solo PDF (una por página)"
      icono={VscCloudUpload}
      onClose={guardando ? () => undefined : onClose}
      onSubmit={enviar}
      pie={
        <>
          <Boton type="button" onClick={onClose} cargando={guardando} variante="secondary">
            Cancelar
          </Boton>
          <Boton type="submit" cargando={guardando}>
            {guardando ? (fotos.length ? 'Convirtiendo y subiendo…' : 'Subiendo…') : 'Guardar'}
          </Boton>
        </>
      }
    >
      <CampoFormulario etiqueta="Archivo" requerido error={errores.archivo}>
        <input
          ref={entrada}
          type="file"
          multiple
          accept="application/pdf,.pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => elegir(e.target.files)}
        />

        {!fotos.length ? (
          <BotonLibre
            type="button"
            onClick={() => entrada.current?.click()}
            className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-stroke p-4 text-left transition-colors hover:border-primary/50 dark:border-stroke-dark"
          >
            {pdf ? (
              <VscFilePdf className="h-6 w-6 shrink-0 text-primary dark:text-white/70" />
            ) : (
              <VscFileMedia className="h-6 w-6 shrink-0 text-primary dark:text-white/70" />
            )}
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-black dark:text-white">
                {pdf ? pdf.name : 'Elegir un PDF o fotos'}
              </span>
              <span className="block text-[11px] text-body-color dark:text-body-color-dark">
                {pdf
                  ? `${tamanoLegible(pdf.size)}. Se optimiza al guardar; si pasa de ${MAX_MB_PDF} MB se aligeran un poco sus imágenes`
                  : `Puedes elegir varias fotos (JPG, PNG o WebP, hasta ${MAX_FOTOS}) y se guardan como un solo PDF`}
              </span>
            </span>
          </BotonLibre>
        ) : (
          <div className="space-y-2">
            <ul className="space-y-1.5">
              {fotos.map((f, i) => (
                <li
                  key={`${f.name}-${f.size}-${i}`}
                  className="flex items-center gap-2 rounded-xl border border-stroke p-2 dark:border-stroke-dark"
                >
                  <img src={miniaturas[i]} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-black dark:text-white">{f.name}</span>
                    <span className="block text-[11px] text-body-color dark:text-body-color-dark">
                      Página {i + 1} · {tamanoLegible(f.size)}
                    </span>
                  </span>
                  <BotonIcono
                    etiqueta="Subir de posición"
                    tamano="sm"
                    type="button"
                    onClick={() => mover(i, -1)}
                    disabled={guardando || i === 0}
                  >
                    <VscArrowUp className="h-4 w-4" />
                  </BotonIcono>
                  <BotonIcono
                    etiqueta="Bajar de posición"
                    tamano="sm"
                    type="button"
                    onClick={() => mover(i, 1)}
                    disabled={guardando || i === fotos.length - 1}
                  >
                    <VscArrowDown className="h-4 w-4" />
                  </BotonIcono>
                  <BotonIcono
                    etiqueta="Quitar foto"
                    tamano="sm"
                    type="button"
                    onClick={() => quitar(i)}
                    disabled={guardando}
                  >
                    <VscClose className="h-4 w-4" />
                  </BotonIcono>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-body-color dark:text-body-color-dark">
                Se guardarán como{' '}
                <b>
                  un PDF de {fotos.length} {fotos.length === 1 ? 'página' : 'páginas'}
                </b>
                , en este orden.
              </p>
              <Boton
                type="button"
                onClick={() => entrada.current?.click()}
                cargando={guardando}
                disabled={fotos.length >= MAX_FOTOS}
                variante="secondary"
                tamano="sm"
                className="inline-flex shrink-0 items-center gap-1"
              >
                <VscAdd className="h-3.5 w-3.5" />
                Agregar más
              </Boton>
            </div>
          </div>
        )}
      </CampoFormulario>
      <CampoFormulario etiqueta="Nombre del documento" requerido error={errores.nombre}>
        <input
          className="campo"
          value={nombre}
          maxLength={120}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej.: Tarjeta de propiedad"
        />
      </CampoFormulario>
    </ModalBase>
  );
};
