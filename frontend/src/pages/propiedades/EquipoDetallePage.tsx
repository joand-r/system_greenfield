import React, { useEffect, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { VscAdd, VscEdit, VscTools } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaTractorSolid, LiaTruckPickupSolid } from 'react-icons/lia';
import { PaginaProp, Selector, PieModal, CampoNota, EditorLineas, lineasValidas, Kpi, Dato, Vacio, type LineaForm } from '../../components/propiedades/comunes';
import { ModalCarga } from '../../components/propiedades/ModalCarga';
import { ModalMantenimiento } from '../../components/propiedades/ModalMantenimiento';
import { LineaTiempoEquipo } from '../../components/propiedades/LineaTiempoEquipo';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { CuandoToca, EstadoTareaCelda } from '../../components/propiedades/CuandoToca';
import { Insignia } from '../../components/ui/Insignia';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { estadoTareas, lecturaActual, rendimientoCarga, type EstadoTarea } from '../../services/propiedades/store';
import { bs, cant, fechaCorta } from '../../components/propiedades/format';
import { hoyISO } from '../../utils/fecha';
import { ESTADOS_EQUIPO } from './EquiposPage';
import type { CargaCombustible, EstadoEquipo, MantenimientoEquipo } from '../../components/propiedades/types';
import { etiquetaLote, ordenarLotes } from '../../components/propiedades/types';
import { Boton } from '../../components/ui/Boton';
import { BotonLink } from '../../components/ui/Controles';

type Vista = 'resumen' | 'bitacora' | 'plan' | 'mantenimientos' | 'combustible';
type Modal = null | 'bitacora' | 'tarea' | 'mantenimiento' | 'carga' | 'codigo';
const VISTAS: Vista[] = ['resumen', 'bitacora', 'plan', 'mantenimientos', 'combustible'];


/** Hoja de vida de un equipo: resumen, bitácora de uso, plan y registro de mantenimiento, y combustible */
export const EquipoDetallePage: React.FC = () => {
  const { id } = useParams();
  const p = usePropiedades();
  const toast = useToast();
  const [params] = useSearchParams();
  const pedida = params.get('vista') as Vista | null;
  const [vista, setVista] = useState<Vista>(pedida && VISTAS.includes(pedida) ? pedida : 'resumen');
  // Se vuelve a la lista desde la que se entró (Equipos 1 o Equipos 2)
  const lista = useLocation().pathname.includes('/equipos-2') ? '/admin/propiedades/equipos-2' : '/admin/propiedades/equipos';
  const [modal, setModal] = useState<Modal>(null);
  const q = p.e.equipos.find((x) => x.id === Number(id));
  useEffect(() => {
    document.title = `${q?.nombre ?? 'Equipo'} | Propiedades`;
  }, [q?.nombre]);

  const [nuevoCodigo, setNuevoCodigo] = useState('');
  const [bit, setBit] = useState({ fecha: hoyISO(), operadorId: '', origen: '', destino: '', loteId: '', labor: '', lecturaInicial: '', lecturaFinal: '', nota: '' });
  const [tar, setTar] = useState({ nombre: '', mide: 'medidor' as 'medidor' | 'dias' | 'ambos', cadaValor: '', cadaDias: '', ultimaFecha: '', ultimaLectura: '', kit: [] as LineaForm[] });

  if (!q || !p.enAlcance(q.propiedadId))
    return (
      <PaginaProp titulo="Equipo" icono={LiaTractorSolid} regresarA={lista} sinPropiedad>
        <div className="tarjeta"><Vacio icono={LiaTractorSolid} titulo="No se encontró el equipo" texto="Puede que esté en otra propiedad o que ya no exista." /></div>
      </PaginaProp>
    );

  const un = q.tipoMedidor === 'horas' ? 'h' : 'km';
  const actual = lecturaActual(p.e, q);
  const tareas = estadoTareas(p.e, q);
  const mants = p.e.mantenimientos.filter((m) => m.equipoId === q.id).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  const cargas = p.e.cargas.filter((c) => c.equipoId === q.id).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  const litros = cargas.reduce((s, c) => s + c.litros, 0);
  const rends = cargas.map((c) => rendimientoCarga(p.e, c)).filter((r): r is { valor: number; unidad: string } => !!r);
  const rendProm = rends.length ? rends.reduce((s, r) => s + r.valor, 0) / rends.length : null;
  const Icono = q.tipoActivo === 'VEHICULO' ? LiaTruckPickupSolid : LiaTractorSolid;
  const puede = p.puede.equiposRegistrar;
  const personal = p.e.personal.filter((x) => p.e.propiedades.find((o) => o.id === q.propiedadId)?.personalIds.includes(x.id));

  const guardarCodigo = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const r = await p.a.guardarEquipo({ ...q, codigo: nuevoCodigo.trim().toUpperCase() });
    if (!r.ok) return toast.warning('Revisa el código', r.error);
    toast.success('Código actualizado');
    setModal(null);
  };
  const guardarBitacora = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const r = await p.a.registrarBitacora({ equipoId: q.id, fecha: bit.fecha, operadorId: bit.operadorId ? Number(bit.operadorId) : null, origen: bit.origen.trim(), destino: bit.destino.trim(), loteId: bit.loteId ? Number(bit.loteId) : null, labor: bit.labor.trim(), lecturaInicial: Number(bit.lecturaInicial), lecturaFinal: Number(bit.lecturaFinal), nota: bit.nota.trim() });
    if (!r.ok) return toast.error('No se pudo registrar', r.error);
    toast.success('Uso registrado');
    setModal(null);
  };
  const guardarTarea = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const r = await p.a.guardarTarea({ equipoId: q.id, nombre: tar.nombre, cadaValor: tar.mide !== 'dias' && tar.cadaValor ? Number(tar.cadaValor) : null, cadaDias: tar.mide !== 'medidor' && tar.cadaDias ? Number(tar.cadaDias) : null, ultimaFecha: tar.ultimaFecha || null, ultimaLectura: tar.ultimaLectura !== '' ? Number(tar.ultimaLectura) : null, kit: lineasValidas(tar.kit).map((l) => ({ itemId: l.itemId, cantidad: l.cantidad })), activo: true });
    if (!r.ok) return toast.warning('Revisa la tarea', r.error);
    toast.success('Tarea agregada al plan');
    setModal(null);
  };
  const insumosCatalogo = p.e.items.filter((i) => i.activo && i.clase === 'consumible').map((i) => ({ id: i.id, nombre: i.nombre, unidad: p.lista(i.unidadId).toLowerCase(), sublabel: p.lista(i.categoriaId) }));
  const costoInsumos = (m: MantenimientoEquipo) => m.insumos.reduce((t, l) => t + l.cantidad * p.costo(l.itemId), 0);

  const colMant: Columna<MantenimientoEquipo>[] = [
    { titulo: 'Fecha', render: (m) => fechaCorta(m.fecha) },
    { titulo: 'Tipo', render: (m) => <Insignia tono={m.tipo === 'correctivo' ? 'error' : 'ok'}>{m.tipo === 'correctivo' ? 'Correctivo' : 'Preventivo'}</Insignia> },
    { titulo: 'Taller', render: (m) => p.e.talleres.find((t) => t.id === m.tallerId)?.nombre ?? 'Propio' },
    { titulo: 'Trabajo', render: (m) => <span>{m.descripcion || '—'}{m.tareaIds.length > 0 && <span className="block text-[11px] text-body-color dark:text-body-color-dark">{m.tareaIds.map((t) => p.e.planTareas.find((x) => x.id === t)?.nombre).join(', ')}</span>}</span> },
    { titulo: 'Lectura', derecha: true, render: (m) => `${cant(m.lectura)} ${un}` },
    ...(p.puede.costos ? [{ titulo: 'Costo', derecha: true, render: (m: MantenimientoEquipo) => <span><b>{bs(m.costoManoObra + costoInsumos(m))}</b>{m.insumos.length > 0 && <span className="block text-[11px] text-body-color dark:text-body-color-dark">insumos {bs(costoInsumos(m))}</span>}</span> }] : []),
  ];
  const colCarga: Columna<CargaCombustible>[] = [
    { titulo: 'Fecha', render: (c) => fechaCorta(c.fecha) },
    { titulo: 'Tanque', render: (c) => p.e.depositos.find((d) => d.id === c.depositoId)?.nombre ?? '—' },
    { titulo: 'Litros', derecha: true, render: (c) => <b>{cant(c.litros)} L</b> },
    { titulo: 'Lectura', derecha: true, render: (c) => `${cant(c.lectura)} ${un}` },
    { titulo: 'Rendimiento', derecha: true, render: (c) => { const r = rendimientoCarga(p.e, c); return r ? `${cant(r.valor)} ${r.unidad}` : '—'; } },
    { titulo: 'Operador', render: (c) => p.persona(c.operadorId) },
  ];

  return (
    <PaginaProp
      titulo={q.nombre}
      descripcion={`${q.codigo} · ${p.lista(q.claseId)} · ${p.propiedad(q.propiedadId)}`}
      icono={Icono}
      regresarA={lista}
      sinPropiedad
      acciones={
        puede && (
          <>
          <Boton type="button" variante="secondary" tamano="sm" onClick={() => { setNuevoCodigo(q.codigo); setModal('codigo'); }}>
            <VscEdit className="h-4 w-4" /> Cambiar código
          </Boton>
          <select aria-label="Estado del equipo" value={q.estado} onChange={async (e) => { const r = await p.a.cambiarEstadoEquipo(q.id, e.target.value as EstadoEquipo); if (!r.ok) return toast.error('No se pudo cambiar', r.error); toast.success('Estado actualizado'); }} className="campo campo-sm w-auto font-bold">
            {(Object.keys(ESTADOS_EQUIPO) as EstadoEquipo[]).map((k) => <option key={k} value={k}>{ESTADOS_EQUIPO[k].texto}</option>)}
          </select>
          </>
        )
      }
    >
      <SegmentedSwitch<Vista>
        value={vista}
        onChange={setVista}
        options={[
          { value: 'resumen', label: 'Resumen' },
          { value: 'bitacora', label: 'Bitácora de uso' },
          { value: 'plan', label: 'Plan de mantenimiento' },
          { value: 'mantenimientos', label: 'Mantenimientos' },
          { value: 'combustible', label: 'Combustible' },
        ]}
      />

      {vista === 'resumen' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi icono={VscTools} etiqueta={q.tipoMedidor === 'horas' ? 'Horómetro' : 'Odómetro'} valor={`${cant(actual)} ${un}`} />
            <Kpi icono={VscTools} etiqueta="Mantenimientos vencidos" valor={tareas.filter((t) => t.estado === 'vencida').length} tono={tareas.some((t) => t.estado === 'vencida') ? 'error' : 'normal'} />
            <Kpi icono={LiaGasPumpSolid} etiqueta="Combustible cargado" valor={`${cant(litros)} L`} />
            <Kpi icono={LiaGasPumpSolid} etiqueta="Rendimiento medio" valor={rendProm != null ? `${cant(rendProm)} ${q.tipoMedidor === 'horas' ? 'L/h' : 'L/100 km'}` : '—'} pie={q.consumoRef ? `Referencia: ${cant(q.consumoRef)}` : undefined} />
          </div>
          <div className="tarjeta grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <Dato etiqueta="Estado"><Insignia tono={ESTADOS_EQUIPO[q.estado].tono}>{ESTADOS_EQUIPO[q.estado].texto}</Insignia></Dato>
            <Dato etiqueta="Marca y modelo">{q.marcaModelo || '—'}</Dato>
            <Dato etiqueta="Año">{q.anio ?? '—'}</Dato>
            <Dato etiqueta="Serie o placa">{q.identificador || '—'}</Dato>
            <Dato etiqueta="Responsable">{p.persona(q.responsableId)}</Dato>
            <Dato etiqueta="Combustible">{q.combustibleItemId ? p.e.items.find((i) => i.id === q.combustibleItemId)?.nombre : 'No usa'}</Dato>
            <Dato etiqueta="Lectura inicial">{cant(q.lecturaInicial)} {un}</Dato>
            <Dato etiqueta="Código del equipo">{q.codigo}</Dato>
          </div>
          <section className="tarjeta space-y-2 p-5">
            <h2 className="font-titulo text-base font-bold text-black dark:text-white">Próximos mantenimientos</h2>
            <TareasLista tareas={tareas} un={un} />
          </section>
        </>
      )}

      {vista === 'bitacora' && (
        <>
          {puede && <div><Boton type="button"  onClick={() => { setBit({ fecha: hoyISO(), operadorId: '', origen: '', destino: '', loteId: '', labor: '', lecturaInicial: String(actual), lecturaFinal: '', nota: '' }); setModal('bitacora'); }}><VscAdd className="h-4 w-4" /> Registrar uso</Boton></div>}
          <LineaTiempoEquipo equipo={q} />
        </>
      )}

      {vista === 'plan' && (
        <>
          {puede && <div><Boton type="button"  onClick={() => { setTar({ nombre: '', mide: 'medidor', cadaValor: '', cadaDias: '', ultimaFecha: hoyISO(), ultimaLectura: String(actual), kit: [] }); setModal('tarea'); }}><VscAdd className="h-4 w-4" /> Nueva tarea</Boton></div>}
          <div className="tarjeta space-y-2 p-5">
            <TareasLista tareas={tareas} un={un} />
            {p.e.planTareas.filter((t) => t.equipoId === q.id && !t.activo).length > 0 && (
              <p className="pt-2 text-[11px] text-body-color dark:text-body-color-dark">
                Desactivadas: {p.e.planTareas.filter((t) => t.equipoId === q.id && !t.activo).map((t) => t.nombre).join(', ')}
              </p>
            )}
          </div>
        </>
      )}

      {vista === 'mantenimientos' && (
        <>
          {puede && <div><Boton type="button" onClick={() => { setModal('mantenimiento'); }}><VscAdd className="h-4 w-4" /> Registrar mantenimiento</Boton></div>}
          <TablaDatos filas={mants} columnas={colMant} clave={(m) => m.id} nombre="mantenimientos" vacio="Todavía no hay mantenimientos registrados." />
        </>
      )}

      {vista === 'combustible' && (
        <>
          {p.puede.combustibleRegistrar && q.combustibleItemId && <div><Boton type="button" onClick={() => setModal('carga')}><VscAdd className="h-4 w-4" /> Cargar combustible</Boton></div>}
          <TablaDatos filas={cargas} columnas={colCarga} clave={(c) => c.id} nombre="cargas" vacio="Todavía no hay cargas de combustible." />
        </>
      )}

      {modal === 'codigo' && (
        <ModalBase isOpen titulo="Cambiar código" subtitulo={q.nombre} icono={VscEdit} onClose={() => setModal(null)} onSubmit={guardarCodigo} pie={<PieModal onCancelar={() => setModal(null)} />}>
          <CampoFormulario etiqueta="Código del equipo" requerido>
            <input type="text" value={nuevoCodigo} maxLength={30} autoFocus onChange={(e) => setNuevoCodigo(e.target.value.toUpperCase())} className="campo uppercase" placeholder="Ej: TR-01" />
          </CampoFormulario>
        </ModalBase>
      )}

      {modal === 'bitacora' && (
        <ModalBase isOpen titulo="Registrar uso" subtitulo={`Lectura actual: ${cant(actual)} ${un}`} icono={Icono} ancho="lg" onClose={() => setModal(null)} onSubmit={guardarBitacora} pie={<PieModal onCancelar={() => setModal(null)} />}>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Fecha" requerido><input type="date" value={bit.fecha} max={hoyISO()} onChange={(e) => setBit({ ...bit, fecha: e.target.value })} className="campo" /></CampoFormulario>
            <CampoFormulario etiqueta="Operador"><Selector value={bit.operadorId} onChange={(v) => setBit({ ...bit, operadorId: v })} placeholder="Sin indicar" opciones={personal.map((x) => ({ id: x.id, label: x.nombre }))} /></CampoFormulario>
            <CampoFormulario etiqueta="Origen"><input type="text" value={bit.origen} maxLength={60} onChange={(e) => setBit({ ...bit, origen: e.target.value })} className="campo" /></CampoFormulario>
            <CampoFormulario etiqueta="Destino"><input type="text" value={bit.destino} maxLength={60} onChange={(e) => setBit({ ...bit, destino: e.target.value })} className="campo" /></CampoFormulario>
            <CampoFormulario etiqueta="Lote"><Selector value={bit.loteId} onChange={(v) => setBit({ ...bit, loteId: v })} placeholder="Ninguno" opciones={ordenarLotes(p.e.lotes.filter((l) => l.propiedadId === q.propiedadId && l.activo)).map((l) => ({ id: l.id, label: etiquetaLote(l) }))} /></CampoFormulario>
            <CampoFormulario etiqueta="Labor"><input type="text" list="labores-eq" value={bit.labor} maxLength={60} onChange={(e) => setBit({ ...bit, labor: e.target.value })} className="campo" /><datalist id="labores-eq">{p.valores('labor').map((l) => <option key={l.id} value={l.nombre} />)}</datalist></CampoFormulario>
            <CampoFormulario etiqueta={`Lectura al salir (${un})`} requerido><input type="number" min="0" step="any" value={bit.lecturaInicial} onChange={(e) => setBit({ ...bit, lecturaInicial: e.target.value })} className="campo" /></CampoFormulario>
            <CampoFormulario etiqueta={`Lectura al volver (${un})`} requerido><input type="number" min="0" step="any" value={bit.lecturaFinal} onChange={(e) => setBit({ ...bit, lecturaFinal: e.target.value })} className="campo" /></CampoFormulario>
            <CampoNota className="sm:col-span-2" value={bit.nota} onChange={(v) => setBit({ ...bit, nota: v })} placeholder="Novedades del viaje o de la jornada..." />
          </div>
        </ModalBase>
      )}

      {modal === 'tarea' && (
        <ModalBase isOpen titulo={`Nueva tarea — ${q.codigo}`} icono={VscTools} ancho="lg" onClose={() => setModal(null)} onSubmit={guardarTarea} pie={<PieModal onCancelar={() => setModal(null)} />}>
          <CampoFormulario etiqueta="Tarea" requerido><input type="text" value={tar.nombre} maxLength={80} onChange={(e) => setTar({ ...tar, nombre: e.target.value })} className="campo" placeholder="Ej: Cambio de aceite de motor + filtro" autoFocus /></CampoFormulario>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Se mide en" requerido>
              <select value={tar.mide} onChange={(e) => setTar({ ...tar, mide: e.target.value as 'medidor' | 'dias' | 'ambos' })} className="campo">
                <option value="medidor">{q.tipoMedidor === 'km' ? 'Kilómetros' : 'Horas de uso'}</option>
                <option value="dias">Días</option>
                <option value="ambos">{q.tipoMedidor === 'km' ? 'Kilómetros' : 'Horas'} y días (lo que ocurra primero)</option>
              </select>
            </CampoFormulario>
            {tar.mide !== 'dias' && (
              <CampoFormulario etiqueta={`Cada cuántos ${q.tipoMedidor === 'km' ? 'km' : 'horas'}`} requerido><input type="number" min="0" step="any" value={tar.cadaValor} onChange={(e) => setTar({ ...tar, cadaValor: e.target.value })} className="campo" /></CampoFormulario>
            )}
            {tar.mide !== 'medidor' && (
              <CampoFormulario etiqueta="Cada cuántos días" requerido><input type="number" min="0" step="1" value={tar.cadaDias} onChange={(e) => setTar({ ...tar, cadaDias: e.target.value })} className="campo" /></CampoFormulario>
            )}
            <CampoFormulario etiqueta="Última vez (fecha)"><input type="date" value={tar.ultimaFecha} max={hoyISO()} onChange={(e) => setTar({ ...tar, ultimaFecha: e.target.value })} className="campo" /></CampoFormulario>
            {tar.mide !== 'dias' && (
              <CampoFormulario etiqueta={`Última vez (${q.tipoMedidor === 'km' ? 'odómetro' : 'horómetro'})`}><input type="number" min="0" step="any" value={tar.ultimaLectura} onChange={(e) => setTar({ ...tar, ultimaLectura: e.target.value })} className="campo" /></CampoFormulario>
            )}
          </div>
          <div className="space-y-2">
            <h3 className="border-b border-stroke pb-1.5 text-[11px] font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:text-body-color-dark">Kit de insumos y repuestos</h3>
            <EditorLineas lineas={tar.kit} onChange={(l) => setTar({ ...tar, kit: l })} items={insumosCatalogo} textoAgregar="Agregar al kit" textoVacio="Sin kit. Si lo agregas, se carga solo al registrar esta tarea." />
          </div>
        </ModalBase>
      )}

      {modal === 'mantenimiento' && <ModalMantenimiento equipoId={q.id} onClose={() => setModal(null)} />}

      {modal === 'carga' && <ModalCarga equipoId={q.id} onClose={() => setModal(null)} />}
    </PaginaProp>
  );

  function TareasLista({ tareas: ts, un: u }: { tareas: EstadoTarea[]; un: string }) {
    if (ts.length === 0) return <Vacio icono={VscTools} titulo="Sin tareas en el plan" texto="Agrega las tareas que se repiten (cambio de aceite, engrase...) para que el sistema avise cuándo tocan." />;
    return (
      <ul className="divide-y divide-stroke text-xs dark:divide-stroke-dark">
        {ts.map((t) => (
          <li key={t.tarea.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <span>
              <b className="text-black dark:text-white">{t.tarea.nombre}</b>
              {t.tarea.kit.length > 0 && <span className="block text-[11px] text-body-color dark:text-body-color-dark">Kit: {t.tarea.kit.map((k) => `${p.e.items.find((i) => i.id === k.itemId)?.nombre} ${cant(k.cantidad)}`).join(', ')}</span>}
              <span className="ml-2 text-body-color dark:text-body-color-dark">
                cada {[t.tarea.cadaValor != null ? `${cant(t.tarea.cadaValor)} ${u}` : null, t.tarea.cadaDias != null ? `${t.tarea.cadaDias} días` : null].filter(Boolean).join(' o ')}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-4">
              <CuandoToca tarea={t} tipoMedidor={q.tipoMedidor} ocultarCada />
              <EstadoTareaCelda tarea={t} tipoMedidor={q.tipoMedidor} />
              {puede && (
                <BotonLink tono="neutro" tamano="xs" subrayado type="button" onClick={async () => { const r = await p.a.alternarTarea(t.tarea.id); if (!r.ok) toast.error('No se pudo cambiar', r.error); }}>
                  Desactivar
                </BotonLink>
              )}
            </span>
          </li>
        ))}
      </ul>
    );
  }
};

export default EquipoDetallePage;
