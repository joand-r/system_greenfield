import React, { useEffect, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { VscAdd, VscSend, VscTools } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaTractorSolid, LiaTruckPickupSolid } from 'react-icons/lia';
import { PaginaProp, Selector, PieModal, CampoNota, Kpi, Dato, Vacio } from '../../components/propiedades/comunes';
import { Columnas, Panel } from '../../components/propiedades/graficos/GraficosProp';
import { ModalCarga } from '../../components/propiedades/modales/ModalCarga';
import { ModalMantenimiento } from '../../components/propiedades/modales/ModalMantenimiento';
import { ModalSolicitud } from '../../components/propiedades/modales/ModalSolicitud';
import { TareasDelEquipo } from '../../components/propiedades/equipos/HistorialMantenimiento';
import { resumenEquipo } from '../../components/propiedades/equipos/plazosMantenimiento';
import { LineaTiempoEquipo } from '../../components/propiedades/equipos/LineaTiempoEquipo';
import { ModalBase } from '../../components/ui/ModalBase';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { CuandoToca, EstadoTareaCelda } from '../../components/propiedades/equipos/CuandoToca';
import { Insignia } from '../../components/ui/Insignia';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { useToast } from '../../contexts/ToastContext';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import {
  estadoTareas,
  lecturaActual,
  rendimientoCarga,
  tramoCarga,
  type EstadoTarea,
  type TramoCarga,
} from '../../services/propiedades/store';
import { cant, fechaCorta } from '../../components/propiedades/dominio/format';
import { hoyISO } from '../../utils/fecha';
import { ESTADOS_EQUIPO } from './EquiposPage';
import type { CargaCombustible } from '../../components/propiedades/types';
import { etiquetaLote, ordenarLotes } from '../../components/propiedades/types';
import { Boton, BotonNuevo } from '../../components/ui/Boton';
import { BotonLink } from '../../components/ui/Controles';

type Vista = 'resumen' | 'bitacora' | 'plan' | 'rendimiento';
type Modal = null | 'bitacora' | 'tarea' | 'carga' | 'mantenimiento' | 'solicitud';
const VISTAS: Vista[] = ['resumen', 'bitacora', 'plan', 'rendimiento'];

export const EquipoDetallePage: React.FC = () => {
  const { id } = useParams();
  const p = usePropiedades();
  const toast = useToast();
  const [params] = useSearchParams();
  const pedida = params.get('vista') as Vista | null;
  const [vista, setVista] = useState<Vista>(pedida && VISTAS.includes(pedida) ? pedida : 'resumen');
  const lista = useLocation().pathname.includes('/equipos-2')
    ? '/admin/propiedades/equipos-2'
    : '/admin/propiedades/equipos';
  const [modal, setModal] = useState<Modal>(null);
  const [tareaReg, setTareaReg] = useState<number | undefined>(undefined);
  const q = p.e.equipos.find((x) => x.id === Number(id));
  useEffect(() => {
    document.title = `${q?.nombre ?? 'Equipo'} | Propiedades`;
  }, [q?.nombre]);

  const [bit, setBit] = useState({
    fecha: hoyISO(),
    operadorId: '',
    origen: '',
    destino: '',
    loteId: '',
    labor: '',
    lecturaInicial: '',
    lecturaFinal: '',
    nota: '',
  });
  const [tar, setTar] = useState({
    nombre: '',
    mide: 'medidor' as 'medidor' | 'dias' | 'ambos',
    cadaValor: '',
    cadaDias: '',
    ultimaFecha: '',
    ultimaLectura: '',
  });

  if (!q || !p.enAlcance(q.propiedadId))
    return (
      <PaginaProp titulo="Equipo" icono={LiaTractorSolid} regresarA={lista} sinPropiedad>
        <div className="tarjeta">
          <Vacio
            icono={LiaTractorSolid}
            titulo="No se encontró el equipo"
            texto="Puede que esté en otra propiedad o que ya no exista."
          />
        </div>
      </PaginaProp>
    );

  const tipoMedidor = q.tipoMedidor;
  const un = tipoMedidor === 'horas' ? 'h' : 'km';
  const fuera = (() => {
    const r = resumenEquipo(p.e, q);
    return r.tarde + r.temprano;
  })();
  const actual = lecturaActual(p.e, q);
  const tareas = estadoTareas(p.e, q);
  const cargas = p.e.cargas
    .filter((c) => c.equipoId === q.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  const litros = cargas.reduce((s, c) => s + c.litros, 0);
  const rends = cargas.map((c) => rendimientoCarga(p.e, c)).filter((r): r is { valor: number; unidad: string } => !!r);
  const rendProm = rends.length ? rends.reduce((s, r) => s + r.valor, 0) / rends.length : null;
  const Icono = q.tipoActivo === 'VEHICULO' ? LiaTruckPickupSolid : LiaTractorSolid;
  const puede = p.puede.equiposRegistrar;
  const operadores = p.operadoresDe(q.propiedadId);

  const guardarBitacora = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const r = await p.a.registrarBitacora({
      equipoId: q.id,
      fecha: bit.fecha,
      operadorId: bit.operadorId ? Number(bit.operadorId) : null,
      origen: bit.origen.trim(),
      destino: bit.destino.trim(),
      loteId: bit.loteId ? Number(bit.loteId) : null,
      labor: bit.labor.trim(),
      lecturaInicial: Number(bit.lecturaInicial),
      lecturaFinal: Number(bit.lecturaFinal),
      nota: bit.nota.trim(),
    });
    if (!r.ok) return toast.error('No se pudo registrar', r.error);
    toast.success('Uso registrado');
    setModal(null);
  };
  const guardarTarea = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const r = await p.a.guardarTarea({
      equipoId: q.id,
      nombre: tar.nombre,
      cadaValor: tar.mide !== 'dias' && tar.cadaValor ? Number(tar.cadaValor) : null,
      cadaDias: tar.mide !== 'medidor' && tar.cadaDias ? Number(tar.cadaDias) : null,
      ultimaFecha: tar.ultimaFecha || null,
      ultimaLectura: tar.ultimaLectura !== '' ? Number(tar.ultimaLectura) : null,
      activo: true,
    });
    if (!r.ok) return toast.warning('Revisa la tarea', r.error);
    toast.success('Tarea agregada al plan');
    setModal(null);
  };
  interface FilaCarga {
    c: CargaCombustible;
    n: number;
    tramo: TramoCarga | null;
  }
  const filasCarga: FilaCarga[] = [...cargas].reverse().map((c, n) => ({ c, n, tramo: tramoCarga(p.e, c) }));
  const medidas = filasCarga.filter((f) => f.tramo);
  const ultimoRend = medidas.length ? medidas[medidas.length - 1].tramo : null;
  const unidadRend = q.tipoMedidor === 'horas' ? 'L/h' : 'L/100 km';
  const ultimasMedidas = medidas.slice(-8);
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const litrosPorMes = Array.from({ length: 6 }, (_, i) => {
    const hoy = new Date(`${hoyISO()}T00:00:00`);
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - (5 - i), 1);
    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return {
      etiqueta: MESES[d.getMonth()],
      litros: Math.round(cargas.filter((c) => c.fecha.startsWith(clave)).reduce((t, c) => t + c.litros, 0)),
    };
  });
  const colRend: Columna<FilaCarga>[] = [
    { titulo: 'Carga', render: (f) => <b className="text-black dark:text-white">Carga {f.n}</b> },
    { titulo: 'Fecha', render: (f) => fechaCorta(f.c.fecha) },
    {
      titulo: q.tipoMedidor === 'horas' ? 'Horómetro' : 'Odómetro',
      derecha: true,
      render: (f) => `${cant(f.c.lectura)} ${un}`,
    },
    { titulo: 'Litros', derecha: true, render: (f) => `${cant(f.c.litros)} L` },
    {
      titulo: q.tipoMedidor === 'horas' ? 'Horas trabajadas' : 'Recorrido',
      derecha: true,
      render: (f) => (f.tramo ? `${cant(f.tramo.recorrido)} ${un}` : '—'),
    },
    {
      titulo: 'Rendimiento',
      derecha: true,
      render: (f) =>
        f.tramo ? (
          <b className="text-black dark:text-white">
            {cant(f.tramo.valor)} {f.tramo.unidad}
          </b>
        ) : f.n === 0 ? (
          <span className="text-body-color dark:text-body-color-dark">Punto de partida</span>
        ) : !f.c.tanqueLleno ? (
          <span className="text-body-color dark:text-body-color-dark">Tanque no lleno</span>
        ) : (
          '—'
        ),
    },
    { titulo: 'Operador', render: (f) => p.operador(f.c.operadorId), ocultarMovil: true },
  ];

  return (
    <PaginaProp
      titulo={q.nombre}
      descripcion={`${q.codigo} · ${p.lista(q.claseId)} · ${p.propiedad(q.propiedadId)}`}
      icono={Icono}
      regresarA={lista}
      sinPropiedad
    >
      <SegmentedSwitch<Vista>
        value={vista}
        onChange={setVista}
        options={[
          { value: 'resumen', label: 'Resumen' },
          { value: 'bitacora', label: 'Bitácora de uso' },
          {
            value: 'plan',
            label: fuera > 0 ? `Mantenimiento · ${fuera} ${fuera === 1 ? 'aviso' : 'avisos'}` : 'Mantenimiento',
          },
          { value: 'rendimiento', label: 'Rendimiento' },
        ]}
      />

      {vista === 'resumen' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi
              icono={VscTools}
              etiqueta={q.tipoMedidor === 'horas' ? 'Horómetro' : 'Odómetro'}
              valor={`${cant(actual)} ${un}`}
            />
            <Kpi
              icono={VscTools}
              etiqueta="Mantenimientos vencidos"
              valor={tareas.filter((t) => t.estado === 'vencida').length}
              tono={tareas.some((t) => t.estado === 'vencida') ? 'error' : 'normal'}
            />
            <Kpi icono={LiaGasPumpSolid} etiqueta="Combustible cargado" valor={`${cant(litros)} L`} />
            <Kpi
              icono={LiaGasPumpSolid}
              etiqueta="Rendimiento medio"
              valor={rendProm != null ? `${cant(rendProm)} ${q.tipoMedidor === 'horas' ? 'L/h' : 'L/100 km'}` : '—'}
              pie={q.consumoRef ? `Referencia: ${cant(q.consumoRef)}` : undefined}
            />
          </div>
          <div className="tarjeta grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <Dato etiqueta="Estado">
              <Insignia tono={ESTADOS_EQUIPO[q.estado].tono}>{ESTADOS_EQUIPO[q.estado].texto}</Insignia>
            </Dato>
            <Dato etiqueta="Marca y modelo">{q.marcaModelo || '—'}</Dato>
            <Dato etiqueta="Año">{q.anio ?? '—'}</Dato>
            <Dato etiqueta="Serie o placa">{q.identificador || '—'}</Dato>
            <Dato etiqueta="Nro. de motor">{q.nroMotor || '—'}</Dato>
            <Dato etiqueta="Responsable">{p.persona(q.responsableId)}</Dato>
            <Dato etiqueta="Combustible">
              {q.combustibleItemId ? p.e.items.find((i) => i.id === q.combustibleItemId)?.nombre : 'No usa'}
            </Dato>
            <Dato etiqueta="Lectura inicial">
              {cant(q.lecturaInicial)} {un}
            </Dato>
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
          {puede && (
            <div>
              <Boton
                type="button"
                onClick={() => {
                  setBit({
                    fecha: hoyISO(),
                    operadorId: '',
                    origen: '',
                    destino: '',
                    loteId: '',
                    labor: '',
                    lecturaInicial: String(actual),
                    lecturaFinal: '',
                    nota: '',
                  });
                  setModal('bitacora');
                }}
              >
                <VscAdd className="h-4 w-4" /> Registrar uso
              </Boton>
            </div>
          )}
          <LineaTiempoEquipo equipo={q} />
        </>
      )}

      {vista === 'plan' && (
        <>
          {(puede || p.puede.solicitudes) && (
            <div className="flex flex-wrap gap-2">
              {puede && (
                <BotonNuevo
                  onClick={() => {
                    setTareaReg(undefined);
                    setModal('mantenimiento');
                  }}
                >
                  Nuevo mantenimiento
                </BotonNuevo>
              )}
              {p.puede.solicitudes && (
                <Boton
                  type="button"
                  variante={puede ? 'soft' : 'primary'}
                  onClick={() => {
                    setTareaReg(undefined);
                    setModal('solicitud');
                  }}
                >
                  <VscSend className="h-4 w-4" /> Solicitar mantenimiento
                </Boton>
              )}
              {puede && (
                <Boton
                  type="button"
                  variante="soft"
                  onClick={() => {
                    setTar({
                      nombre: '',
                      mide: 'medidor',
                      cadaValor: '',
                      cadaDias: '',
                      ultimaFecha: hoyISO(),
                      ultimaLectura: String(actual),
                    });
                    setModal('tarea');
                  }}
                >
                  <VscAdd className="h-4 w-4" /> Nueva tarea
                </Boton>
              )}
            </div>
          )}
          <TareasDelEquipo
            equipo={q}
            onRegistrar={(id) => {
              setTareaReg(id);
              setModal('mantenimiento');
            }}
            onSolicitar={(id) => {
              setTareaReg(id);
              setModal('solicitud');
            }}
          />
        </>
      )}

      {vista === 'rendimiento' && (
        <>
          {p.puede.combustibleRegistrar && q.combustibleItemId && (
            <div>
              <BotonNuevo onClick={() => setModal('carga')}>Nueva carga</BotonNuevo>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <Kpi
              icono={LiaGasPumpSolid}
              etiqueta="Rendimiento medio"
              valor={rendProm != null ? `${cant(rendProm)} ${unidadRend}` : '—'}
              pie={
                medidas.length
                  ? `${medidas.length} ${medidas.length === 1 ? 'tramo medido' : 'tramos medidos'}`
                  : undefined
              }
            />
            <Kpi
              icono={LiaGasPumpSolid}
              etiqueta="Última carga"
              valor={ultimoRend ? `${cant(ultimoRend.valor)} ${ultimoRend.unidad}` : '—'}
              pie={ultimoRend ? `${cant(ultimoRend.recorrido)} ${un} con ${cant(ultimoRend.litros)} L` : undefined}
            />
            <Kpi
              icono={LiaGasPumpSolid}
              etiqueta="Referencia del equipo"
              valor={q.consumoRef ? `${cant(q.consumoRef)} ${unidadRend}` : '—'}
            />
          </div>
          {cargas.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              {ultimasMedidas.length > 0 && (
                <Panel
                  titulo="Rendimiento por carga"
                  subtitulo={`${unidadRend}, últimas ${ultimasMedidas.length === 1 ? 'carga' : `${ultimasMedidas.length} cargas`}${q.consumoRef ? ` · referencia ${cant(q.consumoRef)}` : ''}`}
                >
                  <Columnas
                    datos={ultimasMedidas.map((f) => f.tramo!.valor)}
                    decimales={1}
                    unidad={unidadRend}
                    etiquetas={ultimasMedidas.map((f) => fechaCorta(f.c.fecha).slice(0, 5))}
                    descripcion={`Rendimiento en ${unidadRend} de las últimas cargas`}
                  />
                </Panel>
              )}
              <Panel titulo="Litros por mes" subtitulo="Combustible cargado en los últimos 6 meses">
                <Columnas
                  datos={litrosPorMes.map((m) => m.litros)}
                  unidad="L"
                  etiquetas={litrosPorMes.map((m) => m.etiqueta)}
                  descripcion="Litros cargados por mes"
                />
              </Panel>
            </div>
          )}
          <TablaDatos
            filas={[...filasCarga].reverse()}
            columnas={colRend}
            clave={(f) => f.c.id}
            nombre="cargas"
            vacio="Todavía no hay cargas de combustible."
          />
        </>
      )}

      {modal === 'bitacora' && (
        <ModalBase
          isOpen
          titulo="Registrar uso"
          subtitulo={`Lectura actual: ${cant(actual)} ${un}`}
          icono={Icono}
          ancho="lg"
          onClose={() => setModal(null)}
          onSubmit={guardarBitacora}
          pie={<PieModal onCancelar={() => setModal(null)} />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Fecha" requerido>
              <input
                type="date"
                value={bit.fecha}
                max={hoyISO()}
                onChange={(e) => setBit({ ...bit, fecha: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Operador">
              <Selector
                value={bit.operadorId}
                onChange={(v) => setBit({ ...bit, operadorId: v })}
                placeholder="Sin indicar"
                opciones={operadores.map((x) => ({ id: x.id, label: x.nombre }))}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Origen">
              <input
                type="text"
                value={bit.origen}
                maxLength={60}
                onChange={(e) => setBit({ ...bit, origen: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Destino">
              <input
                type="text"
                value={bit.destino}
                maxLength={60}
                onChange={(e) => setBit({ ...bit, destino: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Lote">
              <Selector
                value={bit.loteId}
                onChange={(v) => setBit({ ...bit, loteId: v })}
                placeholder="Ninguno"
                opciones={ordenarLotes(p.e.lotes.filter((l) => l.propiedadId === q.propiedadId && l.activo)).map(
                  (l) => ({ id: l.id, label: etiquetaLote(l) }),
                )}
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Labor">
              <input
                type="text"
                list="labores-eq"
                value={bit.labor}
                maxLength={60}
                onChange={(e) => setBit({ ...bit, labor: e.target.value })}
                className="campo"
              />
              <datalist id="labores-eq">
                {p.valores('labor').map((l) => (
                  <option key={l.id} value={l.nombre} />
                ))}
              </datalist>
            </CampoFormulario>
            <CampoFormulario etiqueta={`Lectura al salir (${un})`} requerido>
              <input
                type="number"
                min="0"
                step="any"
                value={bit.lecturaInicial}
                onChange={(e) => setBit({ ...bit, lecturaInicial: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta={`Lectura al volver (${un})`} requerido>
              <input
                type="number"
                min="0"
                step="any"
                value={bit.lecturaFinal}
                onChange={(e) => setBit({ ...bit, lecturaFinal: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            <CampoNota
              className="sm:col-span-2"
              value={bit.nota}
              onChange={(v) => setBit({ ...bit, nota: v })}
              placeholder="Novedades del viaje o de la jornada..."
            />
          </div>
        </ModalBase>
      )}

      {modal === 'tarea' && (
        <ModalBase
          isOpen
          titulo={`Nueva tarea — ${q.codigo}`}
          icono={VscTools}
          ancho="lg"
          onClose={() => setModal(null)}
          onSubmit={guardarTarea}
          pie={<PieModal onCancelar={() => setModal(null)} />}
        >
          <CampoFormulario etiqueta="Tarea" requerido>
            <input
              type="text"
              value={tar.nombre}
              maxLength={80}
              onChange={(e) => setTar({ ...tar, nombre: e.target.value })}
              className="campo"
              placeholder="Ej: Cambio de aceite de motor + filtro"
              autoFocus
            />
          </CampoFormulario>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoFormulario etiqueta="Se mide en" requerido>
              <select
                value={tar.mide}
                onChange={(e) => setTar({ ...tar, mide: e.target.value as 'medidor' | 'dias' | 'ambos' })}
                className="campo"
              >
                <option value="medidor">{q.tipoMedidor === 'km' ? 'Kilómetros' : 'Horas de uso'}</option>
                <option value="dias">Días</option>
                <option value="ambos">
                  {q.tipoMedidor === 'km' ? 'Kilómetros' : 'Horas'} y días (lo que ocurra primero)
                </option>
              </select>
            </CampoFormulario>
            {tar.mide !== 'dias' && (
              <CampoFormulario etiqueta={`Cada cuántos ${q.tipoMedidor === 'km' ? 'km' : 'horas'}`} requerido>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={tar.cadaValor}
                  onChange={(e) => setTar({ ...tar, cadaValor: e.target.value })}
                  className="campo"
                />
              </CampoFormulario>
            )}
            {tar.mide !== 'medidor' && (
              <CampoFormulario etiqueta="Cada cuántos días" requerido>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={tar.cadaDias}
                  onChange={(e) => setTar({ ...tar, cadaDias: e.target.value })}
                  className="campo"
                />
              </CampoFormulario>
            )}
            <CampoFormulario etiqueta="Última vez (fecha)">
              <input
                type="date"
                value={tar.ultimaFecha}
                max={hoyISO()}
                onChange={(e) => setTar({ ...tar, ultimaFecha: e.target.value })}
                className="campo"
              />
            </CampoFormulario>
            {tar.mide !== 'dias' && (
              <CampoFormulario etiqueta={`Última vez (${q.tipoMedidor === 'km' ? 'odómetro' : 'horómetro'})`}>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={tar.ultimaLectura}
                  onChange={(e) => setTar({ ...tar, ultimaLectura: e.target.value })}
                  className="campo"
                />
              </CampoFormulario>
            )}
          </div>
        </ModalBase>
      )}

      {modal === 'carga' && <ModalCarga equipoId={q.id} onClose={() => setModal(null)} />}
      {modal === 'mantenimiento' && (
        <ModalMantenimiento equipoId={q.id} tareaId={tareaReg} onClose={() => setModal(null)} />
      )}
      {modal === 'solicitud' && <ModalSolicitud equipoId={q.id} tareaId={tareaReg} onClose={() => setModal(null)} />}
    </PaginaProp>
  );

  function TareasLista({ tareas: ts, un: u }: { tareas: EstadoTarea[]; un: string }) {
    if (ts.length === 0)
      return (
        <Vacio
          icono={VscTools}
          titulo="Sin tareas en el plan"
          texto="Agrega las tareas que se repiten (cambio de aceite, engrase...) para que el sistema avise cuándo tocan."
        />
      );
    return (
      <ul className="divide-y divide-stroke text-xs dark:divide-stroke-dark">
        {ts.map((t) => (
          <li key={t.tarea.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <span>
              <b className="text-black dark:text-white">{t.tarea.nombre}</b>
              <span className="ml-2 text-body-color dark:text-body-color-dark">
                cada{' '}
                {[
                  t.tarea.cadaValor != null ? `${cant(t.tarea.cadaValor)} ${u}` : null,
                  t.tarea.cadaDias != null ? `${t.tarea.cadaDias} días` : null,
                ]
                  .filter(Boolean)
                  .join(' o ')}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-4">
              <CuandoToca tarea={t} tipoMedidor={tipoMedidor} ocultarCada />
              <EstadoTareaCelda tarea={t} tipoMedidor={tipoMedidor} />
              {puede && (
                <BotonLink
                  tono="neutro"
                  tamano="xs"
                  subrayado
                  type="button"
                  onClick={async () => {
                    const r = await p.a.alternarTarea(t.tarea.id);
                    if (!r.ok) toast.error('No se pudo cambiar', r.error);
                  }}
                >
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
