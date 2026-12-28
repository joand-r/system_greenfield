import React, { useState } from 'react';
import { VscBook } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { CampoFormulario } from '../ui/CampoFormulario';
import { Boton } from '../ui/Boton';
import { useToast } from '../../contexts/ToastContext';
import { contactoService, type CategoriaContacto, type Contacto } from '../../services/recepcion/contacto.service';
import { comoErrorApp } from '../../utils/errores';

export const CATEGORIAS: { valor: CategoriaContacto; etiqueta: string; plural: string }[] = [
  { valor: 'proveedor', etiqueta: 'Proveedor', plural: 'Proveedores' },
  { valor: 'cliente', etiqueta: 'Cliente', plural: 'Clientes' },
  { valor: 'institucion', etiqueta: 'Institución', plural: 'Instituciones' },
  { valor: 'otro', etiqueta: 'Otro', plural: 'Otros' },
];

interface Props {
  contacto?: Contacto;
  categoria?: CategoriaContacto;
  onClose: () => void;
  onGuardado: () => void;
}

export const ModalContacto: React.FC<Props> = ({ contacto, categoria = 'proveedor', onClose, onGuardado }) => {
  const toast = useToast();
  const [guardando, setGuardando] = useState(false);
  const [f, setF] = useState({
    nombre: contacto?.nombre ?? '',
    empresa: contacto?.empresa ?? '',
    cargo: contacto?.cargo ?? '',
    categoria: contacto?.categoria ?? categoria,
    telefono: contacto?.telefono ?? '',
    telefono2: contacto?.telefono2 ?? '',
    email: contacto?.email ?? '',
    direccion: contacto?.direccion ?? '',
    nota: contacto?.nota ?? '',
  });
  const poner =
    (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setF({ ...f, [k]: e.target.value });

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!f.nombre.trim()) return toast.warning('Falta el nombre', 'Escribe el nombre del contacto');
    if (!f.telefono.trim() && !f.telefono2.trim() && !f.email.trim())
      return toast.warning('Falta cómo ubicarlo', 'Anota al menos un teléfono o un correo');
    setGuardando(true);
    try {
      await contactoService.guardar({ ...f, id: contacto?.id });
      toast.success(contacto ? 'Contacto actualizado' : 'Contacto registrado');
      onGuardado();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.warning('No se pudo guardar', e?.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ModalBase
      isOpen
      titulo={contacto ? 'Editar contacto' : 'Nuevo contacto'}
      icono={VscBook}
      ancho="lg"
      onClose={onClose}
      onSubmit={guardar}
      pie={
        <>
          <Boton type="button" variante="secondary" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit" cargando={guardando}>
            Guardar
          </Boton>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario etiqueta="Nombre" requerido className="sm:col-span-2">
          <input type="text" value={f.nombre} onChange={poner('nombre')} maxLength={120} className="campo" autoFocus />
        </CampoFormulario>
        <CampoFormulario etiqueta="Categoría" requerido>
          <select value={f.categoria} onChange={poner('categoria')} className="campo">
            {CATEGORIAS.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </CampoFormulario>
        <CampoFormulario etiqueta="Empresa o institución">
          <input type="text" value={f.empresa} onChange={poner('empresa')} maxLength={120} className="campo" />
        </CampoFormulario>
        <CampoFormulario etiqueta="Cargo">
          <input type="text" value={f.cargo} onChange={poner('cargo')} maxLength={80} className="campo" />
        </CampoFormulario>
        <CampoFormulario etiqueta="Correo">
          <input type="email" value={f.email} onChange={poner('email')} maxLength={120} className="campo" />
        </CampoFormulario>
        <CampoFormulario etiqueta="Teléfono">
          <input type="tel" value={f.telefono} onChange={poner('telefono')} maxLength={30} className="campo" />
        </CampoFormulario>
        <CampoFormulario etiqueta="Otro teléfono">
          <input type="tel" value={f.telefono2} onChange={poner('telefono2')} maxLength={30} className="campo" />
        </CampoFormulario>
        <CampoFormulario etiqueta="Dirección" className="sm:col-span-2">
          <input type="text" value={f.direccion} onChange={poner('direccion')} maxLength={200} className="campo" />
        </CampoFormulario>
        <CampoFormulario etiqueta="Nota" className="sm:col-span-2">
          <textarea value={f.nota} onChange={poner('nota')} maxLength={1000} rows={2} className="campo" />
        </CampoFormulario>
      </div>
    </ModalBase>
  );
};
