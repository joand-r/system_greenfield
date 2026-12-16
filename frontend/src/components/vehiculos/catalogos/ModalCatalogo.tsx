import React, { useEffect, useState } from 'react';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import type { ConfigCatalogo } from './config';
import type { ItemCatalogo } from '../types';
import { Boton } from '../../ui/Boton';

interface Props {
  isOpen: boolean;
  config: ConfigCatalogo;
  item: ItemCatalogo | null;
  onClose: () => void;
  onGuardar: (d: Partial<ItemCatalogo>) => void;
}

/** Modal único para crear o editar un elemento de cualquier catálogo */
export const ModalCatalogo: React.FC<Props> = ({ isOpen, config, item, onClose, onGuardar }) => {
  const [form, setForm] = useState<Record<string, string>>({});
  const [estado, setEstado] = useState<'ACTIVO' | 'INACTIVO'>('ACTIVO');
  const [errores, setErrores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setForm(Object.fromEntries(config.campos.map((c) => [c.clave, (item?.[c.clave] as string) || ''])));
    setEstado(item?.estado || 'ACTIVO');
    setErrores({});
  }, [isOpen, item, config]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    config.campos.forEach((c) => {
      if (c.requerido && !form[c.clave]?.trim()) err[c.clave] = 'Este campo es obligatorio.';
    });
    setErrores(err);
    if (Object.keys(err).length) return;
    onGuardar({ ...Object.fromEntries(config.campos.map((c) => [c.clave, form[c.clave]?.trim() || null])), estado });
  };

  return (
    <ModalBase
      isOpen={isOpen}
      titulo={item ? `Editar ${config.singular}` : `Nuevo ${config.singular}`}
      subtitulo={item ? 'Modifica los datos' : 'Ingresa los datos para registrarlo'}
      icono={config.icono}
      onClose={onClose}
      onSubmit={enviar}
      pie={
        <>
          <Boton type="button" onClick={onClose} variante="secondary">Cancelar</Boton>
          <Boton type="submit">{item ? 'Guardar cambios' : 'Registrar'}</Boton>
        </>
      }
    >
      {config.campos.map((c) => (
        <CampoFormulario key={c.clave} etiqueta={c.etiqueta} requerido={c.requerido} error={errores[c.clave]}>
          {c.larga ? (
            <textarea rows={3} className="campo resize-none" placeholder={c.placeholder} value={form[c.clave] || ''} onChange={(e) => setForm({ ...form, [c.clave]: e.target.value })} />
          ) : (
            <input className="campo" placeholder={c.placeholder} value={form[c.clave] || ''} onChange={(e) => setForm({ ...form, [c.clave]: e.target.value })} />
          )}
        </CampoFormulario>
      ))}
      <CampoFormulario etiqueta="Estado">
        <select className="campo" value={estado} onChange={(e) => setEstado(e.target.value as 'ACTIVO' | 'INACTIVO')}>
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
        </select>
      </CampoFormulario>
    </ModalBase>
  );
};
