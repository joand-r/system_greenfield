import React, { useState } from 'react';
import { VscPackage } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { CampoFormulario } from '../ui/CampoFormulario';
import { Boton } from '../ui/Boton';
import { useToast } from '../../contexts/ToastContext';
import { inventarioOficinaService, type ItemOficina } from '../../services/recepcion/inventario.service';
import { comoErrorApp } from '../../utils/errores';

interface Props {
  item?: ItemOficina;
  categorias: string[];
  unidades: string[];
  onClose: () => void;
  onGuardado: () => void;
}

export const ModalItemOficina: React.FC<Props> = ({ item, categorias, unidades, onClose, onGuardado }) => {
  const toast = useToast();
  const [guardando, setGuardando] = useState(false);
  const [f, setF] = useState({
    nombre: item?.nombre ?? '',
    categoria: item?.categoria ?? '',
    unidad: item?.unidad ?? 'unidad',
    stockMinimo: String(item?.stockMinimo ?? 0),
  });
  const poner = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!f.nombre.trim()) return toast.warning('Falta el nombre', 'Escribe el nombre del ítem');
    const minimo = Number(f.stockMinimo.replace(',', '.'));
    if (!Number.isFinite(minimo) || minimo < 0)
      return toast.warning('Stock mínimo no válido', 'Escribe 0 o un número mayor');
    setGuardando(true);
    try {
      await inventarioOficinaService.guardarItem({
        id: item?.id,
        nombre: f.nombre.trim(),
        categoria: f.categoria.trim(),
        unidad: f.unidad.trim() || 'unidad',
        stockMinimo: minimo,
      });
      toast.success(item ? 'Ítem actualizado' : 'Ítem registrado');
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
      titulo={item ? 'Editar ítem' : 'Nuevo ítem'}
      subtitulo={item?.codigo}
      icono={VscPackage}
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
        <CampoFormulario etiqueta="Categoría">
          <input
            type="text"
            value={f.categoria}
            onChange={poner('categoria')}
            maxLength={60}
            list="categorias-oficina"
            className="campo"
            placeholder="Papelería, limpieza..."
          />
          <datalist id="categorias-oficina">
            {categorias.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </CampoFormulario>
        <CampoFormulario etiqueta="Unidad">
          <input
            type="text"
            value={f.unidad}
            onChange={poner('unidad')}
            maxLength={20}
            list="unidades-oficina"
            className="campo"
          />
          <datalist id="unidades-oficina">
            {unidades.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </CampoFormulario>
        <CampoFormulario etiqueta="Stock mínimo">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={f.stockMinimo}
            onChange={poner('stockMinimo')}
            className="campo"
          />
        </CampoFormulario>
      </div>
    </ModalBase>
  );
};
