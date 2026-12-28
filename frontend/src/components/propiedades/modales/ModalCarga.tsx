import React, { useState } from 'react';
import { LiaGasPumpSolid } from 'react-icons/lia';
import { ModalBase } from '../../ui/ModalBase';
import { CampoFormulario } from '../../ui/CampoFormulario';
import { SegmentedSwitch } from '../../ui/SegmentedSwitch';
import { Selector, PieModal } from '../comunes';
import { useToast } from '../../../contexts/ToastContext';
import { usePropiedades } from '../../../services/propiedades/usePropiedades';
import { esCombustible, esTanque, lecturaActual } from '../../../services/propiedades/store';
import { cant } from '../dominio/format';
import { hoyISO } from '../../../utils/fecha';
import { etiquetaLote, ordenarLotes } from '../types';

export const ModalCarga: React.FC<{ equipoId?: number; onClose: () => void }> = ({ equipoId, onClose }) => {
  const p = usePropiedades();
  const toast = useToast();
  const equipoInicial = equipoId ? p.e.equipos.find((q) => q.id === equipoId) : undefined;
  const [f, setF] = useState({
    equipoId: equipoId ? String(equipoId) : '',
    fecha: hoyISO(),
    combustibleId: equipoInicial?.combustibleItemId ? String(equipoInicial.combustibleItemId) : '',
    depositoId: '',
    litros: '',
    lectura: '',
    tanqueLleno: true,
    operadorId: '',
    loteId: '',
    labor: '',
  });
  const set = (parche: Partial<typeof f>) => setF((x) => ({ ...x, ...parche }));

  const equipo = p.e.equipos.find((q) => q.id === Number(f.equipoId));
  const equipos = p.e.equipos.filter(
    (q) => p.enAlcance(q.propiedadId) && q.estado !== 'baja' && q.combustibleItemId != null,
  );
  const combustibles = p.e.items.filter((i) => i.activo && esCombustible(p.e, i));
  const combustible = combustibles.find((i) => i.id === Number(f.combustibleId));
  const tanques = equipo
    ? p.e.depositos.filter((d) => d.propiedadId === equipo.propiedadId && d.activo && esTanque(p.e, d))
    : [];
  const hay = f.depositoId && combustible ? p.stockDe(Number(f.depositoId), combustible.id) : null;
  const actual = equipo ? lecturaActual(p.e, equipo) : null;
  const medidor = equipo?.tipoMedidor === 'km' ? 'Odómetro (km)' : 'Horómetro (h)';
  const operadores = p.operadoresDe(equipo?.propiedadId);

  const alElegirEquipo = (v: string) => {
    const q = p.e.equipos.find((x) => x.id === Number(v));
    set({
      equipoId: v,
      combustibleId: q?.combustibleItemId ? String(q.combustibleItemId) : '',
      depositoId: tanquesDe(q?.propiedadId).length === 1 ? String(tanquesDe(q?.propiedadId)[0].id) : '',
      operadorId: '',
      loteId: '',
      lectura: '',
    });
  };
  function tanquesDe(propiedadId?: number) {
    return propiedadId == null
      ? []
      : p.e.depositos.filter((d) => d.propiedadId === propiedadId && d.activo && esTanque(p.e, d));
  }

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!equipo) return toast.warning('Falta el equipo', 'Elige el equipo que se carga');
    if (!combustible) return toast.warning('Falta el combustible', 'Elige qué combustible se carga');
    if (!f.depositoId) return toast.warning('Falta el tanque', 'Elige de qué tanque sale');
    if (!f.operadorId)
      return toast.warning(
        'Falta el operador',
        operadores.length
          ? 'Elige quién carga el combustible'
          : 'Esta propiedad no tiene operadores. Regístralos en Personal por propiedad',
      );
    const r = await p.a.registrarCarga({
      equipoId: equipo.id,
      depositoId: Number(f.depositoId),
      itemId: combustible.id,
      fecha: f.fecha,
      litros: Number(f.litros),
      lectura: Number(f.lectura),
      tanqueLleno: f.tanqueLleno,
      operadorId: Number(f.operadorId),
      loteId: f.loteId ? Number(f.loteId) : null,
      labor: f.labor.trim(),
    });
    if (!r.ok) return toast.error('No se pudo registrar', r.error);
    toast.success('Carga registrada', 'El tanque ya descontó los litros');
    onClose();
  };

  return (
    <ModalBase
      isOpen
      titulo="Cargar combustible"
      icono={LiaGasPumpSolid}
      ancho="lg"
      onClose={onClose}
      onSubmit={guardar}
      pie={<PieModal onCancelar={onClose} texto="Registrar carga" />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario etiqueta="Equipo" requerido>
          <Selector
            value={f.equipoId}
            disabled={equipoId != null}
            onChange={alElegirEquipo}
            placeholder="Elige el equipo"
            opciones={equipos.map((q) => ({ id: q.id, label: `${q.nombre} (${q.codigo})` }))}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Fecha" requerido>
          <input
            type="date"
            value={f.fecha}
            max={hoyISO()}
            onChange={(e) => set({ fecha: e.target.value })}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Combustible" requerido>
          <Selector
            value={f.combustibleId}
            onChange={(v) => set({ combustibleId: v })}
            placeholder="Elige el combustible"
            opciones={combustibles.map((i) => ({ id: i.id, label: i.nombre }))}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Sale de (tanque)" requerido ayuda={hay != null ? `Hay ${cant(hay)} L` : undefined}>
          <Selector
            value={f.depositoId}
            onChange={(v) => set({ depositoId: v })}
            placeholder={equipo ? 'Elige el tanque' : 'Primero elige el equipo'}
            disabled={!equipo}
            opciones={tanques.map((d) => ({ id: d.id, label: d.nombre }))}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Litros cargados" requerido>
          <input
            type="number"
            min="0"
            step="any"
            value={f.litros}
            onChange={(e) => set({ litros: e.target.value })}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta={medidor} requerido ayuda={actual != null ? `Última: ${cant(actual)}` : undefined}>
          <input
            type="number"
            min="0"
            step="any"
            value={f.lectura}
            onChange={(e) => set({ lectura: e.target.value })}
            className="campo"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="¿Se llenó el tanque?" ayuda="Si sí, se calcula el rendimiento.">
          <SegmentedSwitch<'si' | 'no'>
            value={f.tanqueLleno ? 'si' : 'no'}
            onChange={(v) => set({ tanqueLleno: v === 'si' })}
            options={[
              { value: 'si', label: 'Sí' },
              { value: 'no', label: 'No' },
            ]}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Operador" requerido>
          <Selector
            value={f.operadorId}
            onChange={(v) => set({ operadorId: v })}
            placeholder={
              !equipo
                ? 'Primero elige el equipo'
                : operadores.length
                  ? 'Elige el operador'
                  : 'No hay operadores en esta propiedad'
            }
            disabled={!equipo}
            opciones={operadores.map((x) => ({ id: x.id, label: x.nombre }))}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Lote">
          <Selector
            value={f.loteId}
            onChange={(v) => set({ loteId: v })}
            placeholder="Ninguno"
            disabled={!equipo}
            opciones={ordenarLotes(p.e.lotes.filter((l) => l.propiedadId === equipo?.propiedadId && l.activo)).map(
              (l) => ({ id: l.id, label: etiquetaLote(l) }),
            )}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Labor">
          <input
            type="text"
            list="labores-carga"
            value={f.labor}
            maxLength={60}
            onChange={(e) => set({ labor: e.target.value })}
            className="campo"
            placeholder="Siembra, fumigación, traslado..."
          />
          <datalist id="labores-carga">
            {p.valores('labor').map((l) => (
              <option key={l.id} value={l.nombre} />
            ))}
          </datalist>
        </CampoFormulario>
      </div>
    </ModalBase>
  );
};
