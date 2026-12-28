import React, { useState } from 'react';
import { VscWarning } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { Insignia } from '../../ui/Insignia';
import { useToast } from '../../../contexts/ToastContext';
import { usePropiedades } from '../../../services/propiedades/usePropiedades';
import { hoyISO } from '../../../utils/fecha';
import { cant } from '../dominio/format';
import { CampoNota, PieModal, Selector } from '../comunes';
import type { TipoIncidente } from '../types';

const TIPOS: { value: TipoIncidente; label: string }[] = [
  { value: 'dano', label: 'Daño' },
  { value: 'perdida', label: 'Pérdida' },
  { value: 'robo', label: 'Robo' },
];

export const ModalIncidente: React.FC<{ itemId?: number; onClose: () => void }> = ({ itemId, onClose }) => {
  const p = usePropiedades();
  const toast = useToast();
  const depInicial = itemId ? p.depositosAlcance.find((d) => d.activo && p.stockDe(d.id, itemId) > 0) : undefined;
  const [f, setF] = useState({
    itemId: itemId ? String(itemId) : '',
    depositoId: depInicial ? String(depInicial.id) : '',
    fecha: hoyISO(),
    tipo: 'dano' as TipoIncidente,
    cantidad: '1',
    costo: '',
    descripcion: '',
  });
  const item = p.e.items.find((i) => i.id === Number(f.itemId));
  const depositos = p.depositosAlcance.filter((d) => d.activo && (!f.itemId || p.stockDe(d.id, Number(f.itemId)) > 0));
  const herramientas = p.e.items.filter(
    (i) =>
      i.activo &&
      i.clase === 'herramienta' &&
      (f.depositoId
        ? p.stockDe(Number(f.depositoId), i.id) > 0
        : p.depositosAlcance.some((d) => d.activo && p.stockDe(d.id, i.id) > 0)),
  );
  const enDeposito = f.itemId && f.depositoId ? p.stockDe(Number(f.depositoId), Number(f.itemId)) : null;

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!f.itemId || !f.depositoId)
      return toast.warning('Faltan datos', 'Elige la herramienta y el depósito donde estaba');
    if (!f.descripcion.trim()) return toast.warning('Falta la descripción', 'Cuenta qué pasó');
    const r = await p.a.registrarIncidente({
      itemId: Number(f.itemId),
      depositoId: Number(f.depositoId),
      fecha: f.fecha,
      tipo: f.tipo,
      cantidad: Number(f.cantidad),
      costo: f.costo ? Number(f.costo) : 0,
      descripcion: f.descripcion,
    });
    if (!r.ok) return toast.error('No se pudo registrar', r.error);
    toast.success('Incidente registrado', 'Se dio de baja del depósito');
    onClose();
  };

  return (
    <ModalBase
      isOpen
      titulo="Registrar incidente"
      subtitulo="Algo le pasó a una herramienta"
      icono={VscWarning}
      onClose={onClose}
      onSubmit={guardar}
      pie={<PieModal onCancelar={onClose} />}
    >
      {item ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-gray-light px-4 py-3 text-sm dark:bg-white/5">
          <span className="font-bold text-primary dark:text-white">{item.codigo}</span>
          <span className="text-body-color dark:text-body-color-dark">· {item.nombre}</span>
          {enDeposito != null && <Insignia tono="info">{cant(enDeposito)} en el depósito</Insignia>}
        </div>
      ) : (
        <CampoFormulario etiqueta="Herramienta" requerido>
          <Selector
            value={f.itemId}
            onChange={(v) => setF({ ...f, itemId: v })}
            opciones={herramientas.map((i) => ({ id: i.id, label: `${i.codigo} · ${i.nombre}` }))}
          />
        </CampoFormulario>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario etiqueta="Fecha" requerido>
          <input
            type="date"
            value={f.fecha}
            max={hoyISO()}
            onChange={(e) => setF({ ...f, fecha: e.target.value })}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Tipo" requerido>
          <select
            value={f.tipo}
            onChange={(e) => setF({ ...f, tipo: e.target.value as TipoIncidente })}
            className="campo"
          >
            {TIPOS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </CampoFormulario>
        <CampoFormulario etiqueta="Depósito donde estaba" requerido>
          <Selector
            value={f.depositoId}
            onChange={(v) => setF({ ...f, depositoId: v })}
            opciones={depositos.map((d) => ({ id: d.id, label: d.nombre }))}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Cantidad afectada" requerido>
          <input
            type="number"
            min="1"
            step="any"
            value={f.cantidad}
            onChange={(e) => setF({ ...f, cantidad: e.target.value })}
            className="campo"
          />
        </CampoFormulario>
        {p.puede.costos && (
          <CampoFormulario etiqueta="Costo (Bs)">
            <input
              type="number"
              min="0"
              step="any"
              value={f.costo}
              onChange={(e) => setF({ ...f, costo: e.target.value })}
              className="campo"
              placeholder="0"
            />
          </CampoFormulario>
        )}
      </div>
      <CampoNota
        etiqueta="Descripción"
        requerido
        value={f.descripcion}
        onChange={(v) => setF({ ...f, descripcion: v })}
        placeholder="Qué pasó: cómo se dañó, dónde se perdió, quién lo vio..."
      />
    </ModalBase>
  );
};
