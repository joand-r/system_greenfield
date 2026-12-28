import React, { useMemo, useState } from 'react';
import { VscAdd, VscArrowDown, VscArrowUp, VscClose } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { CampoFormulario } from '../ui/CampoFormulario';
import { Boton, BotonIcono } from '../ui/Boton';
import { useToast } from '../../contexts/ToastContext';
import { hoyISO } from '../../utils/fecha';
import { inventarioOficinaService, type OpcionesInventario } from '../../services/recepcion/inventario.service';
import { comoErrorApp } from '../../utils/errores';

export type TipoMovimiento = 'entrada' | 'salida';

interface Linea {
  itemId: string;
  cantidad: string;
}

interface Props {
  tipo: TipoMovimiento;
  opciones: OpcionesInventario;
  itemId?: number;
  onClose: () => void;
  onGuardado: () => void;
}

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 2 });

export const ModalMovimiento: React.FC<Props> = ({ tipo, opciones, itemId, onClose, onGuardado }) => {
  const toast = useToast();
  const entrada = tipo === 'entrada';
  const [guardando, setGuardando] = useState(false);
  const [lineas, setLineas] = useState<Linea[]>([{ itemId: itemId ? String(itemId) : '', cantidad: '' }]);
  const [f, setF] = useState({ fecha: hoyISO(), contactoId: '', referencia: '', nota: '', personalId: '', motivo: '' });
  const poner =
    (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setF({ ...f, [k]: e.target.value });
  const porId = useMemo(() => new Map(opciones.items.map((i) => [String(i.id), i])), [opciones.items]);
  const elegibles = opciones.items.filter((i) => entrada || i.stock > 0);

  const cambiar = (n: number, c: Partial<Linea>) => setLineas(lineas.map((l, i) => (i === n ? { ...l, ...c } : l)));

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!entrada && !f.personalId) return toast.warning('Falta la persona', 'Elige quién recibe los ítems');
    const validas = lineas.filter((l) => l.itemId || l.cantidad);
    if (!validas.length) return toast.warning('Faltan ítems', 'Agrega al menos un ítem');
    const armadas: { itemId: number; cantidad: number }[] = [];
    for (const l of validas) {
      const cantidad = Number(l.cantidad.replace(',', '.'));
      if (!l.itemId) return toast.warning('Falta el ítem', 'Elige el ítem de cada línea');
      if (!Number.isFinite(cantidad) || cantidad <= 0)
        return toast.warning('Cantidad no válida', 'Escribe una cantidad mayor que cero');
      const it = porId.get(l.itemId);
      if (!entrada && it && cantidad > it.stock)
        return toast.warning('No alcanza', `De «${it.nombre}» solo hay ${num(it.stock)} ${it.unidad}`);
      armadas.push({ itemId: Number(l.itemId), cantidad });
    }
    setGuardando(true);
    try {
      if (entrada)
        await inventarioOficinaService.crearEntrada({
          fecha: f.fecha,
          lineas: armadas,
          contactoId: f.contactoId ? Number(f.contactoId) : null,
          referencia: f.referencia.trim(),
          nota: f.nota.trim(),
        });
      else
        await inventarioOficinaService.crearSalida({
          fecha: f.fecha,
          lineas: armadas,
          personalId: Number(f.personalId),
          motivo: f.motivo.trim(),
        });
      toast.success(entrada ? 'Entrada registrada' : 'Salida registrada');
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
      titulo={entrada ? 'Registrar entrada' : 'Registrar salida'}
      icono={entrada ? VscArrowDown : VscArrowUp}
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
        <CampoFormulario etiqueta="Fecha" requerido>
          <input type="date" value={f.fecha} max={hoyISO()} onChange={poner('fecha')} className="campo" />
        </CampoFormulario>
        {entrada ? (
          <>
            <CampoFormulario etiqueta="Proveedor">
              <select value={f.contactoId} onChange={poner('contactoId')} className="campo">
                <option value="">Sin indicar</option>
                {opciones.contactos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                    {c.empresa ? ` · ${c.empresa}` : ''}
                  </option>
                ))}
              </select>
            </CampoFormulario>
            <CampoFormulario etiqueta="Referencia">
              <input
                type="text"
                value={f.referencia}
                onChange={poner('referencia')}
                maxLength={80}
                className="campo"
                placeholder="Nº de factura o nota"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Nota">
              <input type="text" value={f.nota} onChange={poner('nota')} maxLength={500} className="campo" />
            </CampoFormulario>
          </>
        ) : (
          <>
            <CampoFormulario etiqueta="Recibe" requerido>
              <select value={f.personalId} onChange={poner('personalId')} className="campo">
                <option value="">Elige a la persona</option>
                {opciones.personal.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </CampoFormulario>
            <CampoFormulario etiqueta="Motivo" className="sm:col-span-2">
              <input
                type="text"
                value={f.motivo}
                onChange={poner('motivo')}
                maxLength={200}
                className="campo"
                placeholder="Uso diario, reunión..."
              />
            </CampoFormulario>
          </>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">Ítems</p>
        {lineas.map((l, i) => {
          const it = porId.get(l.itemId);
          const usados = new Set(lineas.filter((_, j) => j !== i).map((x) => x.itemId));
          return (
            <div key={i} className="grid grid-cols-[1fr_6.5rem_auto] items-center gap-2">
              <select
                aria-label="Ítem"
                value={l.itemId}
                onChange={(e) => cambiar(i, { itemId: e.target.value })}
                className="campo min-w-0"
              >
                <option value="">Elige el ítem</option>
                {elegibles
                  .filter((x) => !usados.has(String(x.id)))
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nombre} ({num(x.stock)} {x.unidad})
                    </option>
                  ))}
              </select>
              <input
                type="number"
                aria-label="Cantidad"
                inputMode="decimal"
                min={0}
                step="any"
                value={l.cantidad}
                onChange={(e) => cambiar(i, { cantidad: e.target.value })}
                className="campo"
                placeholder={it?.unidad ?? 'Cant.'}
              />
              <BotonIcono
                icono={VscClose}
                etiqueta="Quitar línea"
                tono="peligro"
                tamano="sm"
                disabled={lineas.length === 1}
                onClick={() => setLineas(lineas.filter((_, j) => j !== i))}
              />
            </div>
          );
        })}
        <Boton
          type="button"
          variante="secondary"
          icono={VscAdd}
          onClick={() => setLineas([...lineas, { itemId: '', cantidad: '' }])}
        >
          Agregar ítem
        </Boton>
      </div>
    </ModalBase>
  );
};
