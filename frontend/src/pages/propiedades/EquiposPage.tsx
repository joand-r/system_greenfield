import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscAdd, VscCircleSlash, VscListFlat, VscPass, VscTools, VscWarning } from 'react-icons/vsc';
import { LiaTractorSolid, LiaTruckPickupSolid } from 'react-icons/lia';
import { PaginaProp, Selector, PieModal, Vacio } from '../../components/propiedades/comunes';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Insignia, type TonoInsignia } from '../../components/ui/Insignia';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { estadoTareas, esCombustible, lecturaActual } from '../../services/propiedades/store';
import { cant } from '../../components/propiedades/dominio/format';
import type { EstadoEquipo } from '../../components/propiedades/types';
import { Boton } from '../../components/ui/Boton';

export const ESTADOS_EQUIPO: Record<EstadoEquipo, { texto: string; tono: TonoInsignia }> = {
  operativo: { texto: 'Operativo', tono: 'ok' },
  mantenimiento: { texto: 'En mantenimiento', tono: 'aviso' },
  fuera_servicio: { texto: 'Fuera de servicio', tono: 'error' },
  baja: { texto: 'De baja', tono: 'neutro' },
};

type FiltroEquipo = 'todos' | 'operativo' | 'mantenimiento' | 'fuera_servicio' | 'vencidos';

export const EquiposPage: React.FC = () => {
  const p = usePropiedades();
  const toast = useToast();
  const [form, setForm] = useState<{
    activoId: string;
    codigo: string;
    nroMotor: string;
    propiedadId: string;
    claseId: string;
    tipoMedidor: 'horas' | 'km';
    lecturaInicial: string;
    combustibleItemId: string;
    consumoRef: string;
    responsableId: string;
  } | null>(null);
  useEffect(() => {
    document.title = 'Equipos | Propiedades';
  }, []);

  const [filtro, setFiltro] = useState<FiltroEquipo>('todos');
  const equipos = p.e.equipos.filter((q) => p.enVisibles(q.propiedadId));
  const nVencidos = (q: (typeof equipos)[number]) => estadoTareas(p.e, q).filter((t) => t.estado === 'vencida').length;
  const cuenta = (e: 'operativo' | 'mantenimiento' | 'fuera_servicio') => equipos.filter((q) => q.estado === e).length;
  const visibles = equipos.filter((q) =>
    filtro === 'todos' ? true : filtro === 'vencidos' ? nVencidos(q) > 0 : q.estado === filtro,
  );
  const libres = p.e.activosDisponibles.filter((a) => !p.e.equipos.some((q) => q.activoId === a.id));
  const set = (parche: Partial<NonNullable<typeof form>>) => setForm((f) => (f ? { ...f, ...parche } : f));

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    const a = libres.find((x) => x.id === Number(form.activoId));
    if (!a) return toast.warning('Falta el activo', 'Elige el activo que se vuelve equipo');
    if (!form.codigo.trim())
      return toast.warning('Falta el código', 'Escribe el código con el que ustedes conocen al equipo');
    if (!form.propiedadId) return toast.warning('Falta la propiedad', 'Elige dónde trabaja el equipo');
    const r = await p.a.habilitarEquipo({
      activoId: a.id,
      codigo: form.codigo.trim().toUpperCase(),
      nombre: a.nombre,
      tipoActivo: a.tipo,
      marcaModelo: a.marcaModelo,
      anio: a.anio,
      identificador: a.identificador,
      nroMotor: form.nroMotor.trim(),
      propiedadId: Number(form.propiedadId),
      claseId: form.claseId ? Number(form.claseId) : null,
      tipoMedidor: form.tipoMedidor,
      lecturaInicial: Number(form.lecturaInicial) || 0,
      combustibleItemId: form.combustibleItemId ? Number(form.combustibleItemId) : null,
      consumoRef: form.consumoRef ? Number(form.consumoRef) : null,
      responsableId: form.responsableId ? Number(form.responsableId) : null,
    });
    if (!r.ok) return toast.error('No se pudo habilitar', r.error);
    toast.success('Equipo habilitado');
    setForm(null);
  };

  return (
    <PaginaProp
      sinPropiedad
      titulo="Equipos"
      descripcion="Maquinaria y vehículos de campo, con su hoja de vida."
      icono={LiaTractorSolid}
      meta={`${equipos.length} equipo${equipos.length === 1 ? '' : 's'}`}
      acciones={
        p.puede.equiposRegistrar && (
          <Boton
            type="button"
            onClick={() =>
              setForm({
                activoId: '',
                codigo: '',
                nroMotor: '',
                propiedadId: p.propiedadPorDefecto,
                claseId: '',
                tipoMedidor: 'horas',
                lecturaInicial: '0',
                combustibleItemId: '',
                consumoRef: '',
                responsableId: '',
              })
            }
          >
            <VscAdd className="h-4 w-4" /> Habilitar equipo
          </Boton>
        )
      }
    >
      {equipos.length === 0 ? (
        <div className="tarjeta">
          <Vacio
            icono={LiaTractorSolid}
            titulo="Todavía no hay equipos"
            texto='Primero registra la maquinaria o el vehículo en Activos y luego habilítalo aquí con "Habilitar equipo".'
          />
        </div>
      ) : (
        <>
          <TarjetasFiltro<FiltroEquipo>
            etiqueta="Filtrar equipos"
            valor={filtro}
            onChange={setFiltro}
            opciones={[
              { valor: 'operativo', titulo: 'Operativos', icono: VscPass, tono: 'ok', cuenta: cuenta('operativo') },
              {
                valor: 'mantenimiento',
                titulo: 'En mantenimiento',
                icono: VscTools,
                tono: 'aviso',
                cuenta: cuenta('mantenimiento'),
              },
              {
                valor: 'fuera_servicio',
                titulo: 'Fuera de servicio',
                icono: VscCircleSlash,
                tono: 'peligro',
                cuenta: cuenta('fuera_servicio'),
              },
              {
                valor: 'vencidos',
                titulo: 'Con mantenimiento vencido',
                icono: VscWarning,
                tono: 'peligro',
                cuenta: equipos.filter((q) => nVencidos(q) > 0).length,
              },
              {
                valor: 'todos',
                titulo: 'Todos los equipos',
                icono: VscListFlat,
                tono: 'primario',
                cuenta: equipos.length,
              },
            ]}
          />
          {visibles.length === 0 && (
            <div className="tarjeta">
              <Vacio
                icono={VscListFlat}
                titulo="Ningún equipo con ese filtro"
                texto="Prueba con otra tarjeta o elige «Todos los equipos»."
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((q) => {
              const vencidas = nVencidos(q);
              const Icono = q.tipoActivo === 'VEHICULO' ? LiaTruckPickupSolid : LiaTractorSolid;
              return (
                <Link
                  key={q.id}
                  to={`/admin/propiedades/equipos/${q.id}`}
                  className="tarjeta flex flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                      <Icono className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-titulo text-base font-bold text-black dark:text-white">{q.nombre}</p>
                      <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
                        {q.codigo} · {p.lista(q.claseId)} · {p.propiedad(q.propiedadId)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Insignia tono={ESTADOS_EQUIPO[q.estado].tono}>{ESTADOS_EQUIPO[q.estado].texto}</Insignia>
                    {vencidas > 0 && (
                      <Insignia tono="error">
                        {vencidas} mantenimiento{vencidas === 1 ? '' : 's'} vencido{vencidas === 1 ? '' : 's'}
                      </Insignia>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <p>
                      <span className="block text-[10px] font-bold uppercase text-body-color dark:text-body-color-dark">
                        {q.tipoMedidor === 'horas' ? 'Horómetro' : 'Odómetro'}
                      </span>
                      <b className="text-black dark:text-white">
                        {cant(lecturaActual(p.e, q))} {q.tipoMedidor === 'horas' ? 'h' : 'km'}
                      </b>
                    </p>
                    <p>
                      <span className="block text-[10px] font-bold uppercase text-body-color dark:text-body-color-dark">
                        Responsable
                      </span>
                      <b className="text-black dark:text-white">{p.persona(q.responsableId)}</b>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}

      {form && (
        <ModalBase
          isOpen
          titulo="Habilitar equipo"
          icono={VscTools}
          ancho="lg"
          onClose={() => setForm(null)}
          onSubmit={guardar}
          pie={<PieModal onCancelar={() => setForm(null)} texto="Habilitar" />}
        >
          {libres.length === 0 ? (
            <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              No hay activos de maquinaria o vehículo sin habilitar. Regístralos primero en Activos.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoFormulario etiqueta="Activo" requerido>
                <Selector
                  value={form.activoId}
                  onChange={(v) =>
                    set({ activoId: v, nroMotor: libres.find((a) => a.id === Number(v))?.nroMotor ?? '' })
                  }
                  opciones={libres.map((a) => ({ id: a.id, label: `${a.nombre} (${a.codigo})` }))}
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Código del equipo" requerido>
                <input
                  type="text"
                  value={form.codigo}
                  maxLength={30}
                  onChange={(e) => set({ codigo: e.target.value.toUpperCase() })}
                  className="campo uppercase"
                  placeholder="Ej: TR-01"
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Nro. de motor">
                <input
                  type="text"
                  value={form.nroMotor}
                  maxLength={60}
                  onChange={(e) => set({ nroMotor: e.target.value })}
                  className="campo"
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Propiedad" requerido>
                <Selector
                  value={form.propiedadId}
                  onChange={(v) => set({ propiedadId: v, responsableId: '' })}
                  opciones={p.visibles.map((q) => ({ id: q.id, label: q.nombre }))}
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Clase de equipo">
                <Selector
                  value={form.claseId}
                  onChange={(v) => set({ claseId: v })}
                  placeholder="Sin clase"
                  opciones={p.valores('clase_equipo').map((l) => ({ id: l.id, label: l.nombre }))}
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Se mide en">
                <SegmentedSwitch<'horas' | 'km'>
                  value={form.tipoMedidor}
                  onChange={(v) => set({ tipoMedidor: v })}
                  options={[
                    { value: 'horas', label: 'Horas' },
                    { value: 'km', label: 'Kilómetros' },
                  ]}
                />
              </CampoFormulario>
              <CampoFormulario etiqueta={`Lectura inicial (${form.tipoMedidor === 'horas' ? 'h' : 'km'})`}>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.lecturaInicial}
                  onChange={(e) => set({ lecturaInicial: e.target.value })}
                  className="campo"
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Combustible que usa">
                <Selector
                  value={form.combustibleItemId}
                  onChange={(v) => set({ combustibleItemId: v })}
                  placeholder="No usa combustible"
                  opciones={p.e.items
                    .filter((i) => i.activo && esCombustible(p.e, i))
                    .map((i) => ({ id: i.id, label: i.nombre }))}
                />
              </CampoFormulario>
              <CampoFormulario
                etiqueta={`Consumo de referencia (${form.tipoMedidor === 'horas' ? 'L/h' : 'L/100 km'})`}
              >
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.consumoRef}
                  onChange={(e) => set({ consumoRef: e.target.value })}
                  className="campo"
                />
              </CampoFormulario>
              <CampoFormulario etiqueta="Responsable" className="sm:col-span-2">
                <Selector
                  value={form.responsableId}
                  onChange={(v) => set({ responsableId: v })}
                  placeholder="Sin responsable"
                  opciones={p.e.personal
                    .filter((x) =>
                      p.e.propiedades.find((q) => q.id === Number(form.propiedadId))?.personalIds.includes(x.id),
                    )
                    .map((x) => ({ id: x.id, label: x.nombre }))}
                />
              </CampoFormulario>
            </div>
          )}
        </ModalBase>
      )}
    </PaginaProp>
  );
};

export default EquiposPage;
