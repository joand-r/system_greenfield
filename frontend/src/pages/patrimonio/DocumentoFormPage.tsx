import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { VscAdd, VscCheck, VscCloudUpload, VscSave, VscSync, VscTrash } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { Boton } from '../../components/ui/Boton';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { Interruptor } from '../../components/ui/Controles';
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch';
import { Panel } from '../../components/propiedades/graficos/GraficosProp';
import { useToast } from '../../contexts/ToastContext';
import { AvisoDiseno, FotoInmueble } from '../../components/patrimonio/Comunes';
import { TablaValores } from '../../components/patrimonio/TablaValores';
import { ZonaSubida } from '../../components/patrimonio/ZonaSubida';
import { ModalInmueble } from '../../components/patrimonio/ModalInmueble';
import {
  INMUEBLES,
  ORDEN_TIPOS,
  PERSONAL_GERENCIA,
  TIPOS,
  TIPOS_LICENCIA,
  TIPOS_MARCA,
  padronDe,
  TIPO_CAMBIO_EJEMPLO,
  VALORES_AVALUO,
  docPorId,
  inmuebleDe,
  nombreAuto,
  tipoDeSlug,
  tipoLugarDe,
  type Archivo,
  type EstadoAvaluo,
  type Inmueble,
  type TipoDoc,
} from '../../components/patrimonio/datos';

const TIPOS_LUGAR = ['Oficina', 'Almacén', 'Center', 'Otro'];

export const DocumentoFormPage: React.FC = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const toast = useToast();
  const existente = docPorId(id);
  const [tipo, setTipo] = useState<TipoDoc>(
    existente?.tipo ??
      tipoDeSlug(params.get('tipo') ?? '') ??
      (ORDEN_TIPOS.includes(params.get('tipo') as TipoDoc) ? (params.get('tipo') as TipoDoc) : 'licencia'),
  );
  const [comunes, setComunes] = useState({
    nombre: existente?.nombre ?? '',
    entidad: existente?.entidad ?? '',
    relacionado: existente?.relacionado ?? '',
    emision: existente?.emision ?? '',
    vence: existente?.vence ?? '',
    responsable: existente?.responsable ?? PERSONAL_GERENCIA[0],
    enTramite: existente?.base === 'EN_TRAMITE',
  });
  const [datos, setDatos] = useState<Record<string, string>>(existente?.datos ?? {});
  const [subtipo, setSubtipo] = useState(
    existente?.subtipo ?? (params.get('tipo') === 'padron' ? (params.get('producto') ?? '') : ''),
  );
  const [archivos, setArchivos] = useState<Archivo[]>(existente?.archivos ?? []);

  const a0 = existente?.avaluo;
  const [inmuebles, setInmuebles] = useState<Inmueble[]>(INMUEBLES);
  const [modalInmueble, setModalInmueble] = useState(false);
  const [av, setAv] = useState({
    estado: (a0?.estado ?? 'EN_PROCESO') as EstadoAvaluo,
    fechaTasacion: a0?.fechaTasacion ?? '',
    inmuebleId: a0?.inmuebleId ?? (Number(params.get('inmueble')) || 0),
    banco: a0?.banco ?? '',
    tipoCambio: a0?.tipoCambio != null ? String(a0.tipoCambio) : String(TIPO_CAMBIO_EJEMPLO),
  });
  const [valores, setValores] = useState<Record<string, { bs: string; usd: string }>>(
    Object.fromEntries(
      VALORES_AVALUO.map((v) => [
        v.clave,
        {
          bs: a0?.valores[v.clave]?.bs != null ? String(a0.valores[v.clave].bs) : '',
          usd: a0?.valores[v.clave]?.usd != null ? String(a0.valores[v.clave].usd) : '',
        },
      ]),
    ),
  );
  const tc = Number(av.tipoCambio.replace(',', '.')) || 0;
  const cambiarValor = (clave: string, lado: 'bs' | 'usd', texto: string) => {
    const num = Number(texto);
    const otro = lado === 'bs' ? 'usd' : 'bs';
    const calc =
      texto !== '' && tc > 0 && !Number.isNaN(num) ? String(Math.round(lado === 'bs' ? num / tc : num * tc)) : '';
    setValores((v) => ({ ...v, [clave]: { [lado]: texto, [otro]: calc } as { bs: string; usd: string } }));
  };

  const t = TIPOS[tipo];
  const esAvaluo = tipo === 'avaluo';
  const campos = useMemo(() => t.campos, [t]);
  const evaluado = av.estado === 'EVALUADO';
  const simple = tipo === 'padron' || tipo === 'licencia' || tipo === 'marca';
  const esContrato = tipo === 'contrato';
  const nuevaLicencia = (tipo === 'licencia' || tipo === 'padron') && !existente;
  const renovableForm = tipo === 'licencia' || tipo === 'padron' || tipo === 'contrato';
  const padronExistente = tipo === 'padron' && !existente && subtipo ? padronDe(subtipo) : undefined;
  const inmSel = inmuebleDe(av.inmuebleId) ?? inmuebles.find((i) => i.id === av.inmuebleId);
  const nombreArmado = nombreAuto(tipo, {
    subtipo,
    inmueble: esAvaluo ? inmSel?.nombre : undefined,
    lugar: [tipoLugarDe(datos), datos.ubicacion].filter(Boolean).join(' · '),
    fechaTasacion: av.fechaTasacion,
  });
  const opcionesSubtipo = tipo === 'licencia' ? TIPOS_LICENCIA : TIPOS_MARCA;
  useEffect(() => {
    document.title = `${existente ? 'Editar' : 'Agregar'} documento | Patrimonio`;
  }, [existente]);

  const set = (p: Partial<typeof comunes>) => setComunes((c) => ({ ...c, ...p }));
  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    toast.info('Vista de diseño', 'Todavía no se guarda nada: esta pantalla es solo para ver cómo quedará.');
  };
  const simularSubida = () =>
    setArchivos((x) =>
      esAvaluo || simple || tipo === 'contrato'
        ? [
            {
              nombre: esAvaluo ? 'avaluo-completo.pdf' : `${t.slug}-ejemplo.pdf`,
              formato: 'PDF',
              kb: esAvaluo ? 3200 : 780,
              paginas: esAvaluo ? 24 : 2,
            },
          ]
        : [...x, { nombre: `documento-${x.length + 1}.pdf`, formato: 'PDF', kb: 640 + x.length * 120, paginas: 3 }],
    );
  const quitarArchivo = (n: string) => setArchivos((x) => x.filter((y) => y.nombre !== n));

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo={existente ? `Editar ${existente.codigo}` : `Agregar ${t.titulo.toLowerCase()}`}
        descripcion={
          esAvaluo
            ? 'Qué se evaluó, qué banco lo evaluó, cuándo y su resumen de valores.'
            : simple
              ? t.descripcion
              : 'Primero lo común a todos; después lo propio de la documentación elegida.'
        }
        icono={t.icono}
        regresarA={
          existente
            ? `/admin/patrimonio/documento/${existente.id}`
            : tipo === 'avaluo'
              ? params.get('inmueble')
                ? `/admin/patrimonio/inmueble/${params.get('inmueble')}`
                : '/admin/patrimonio/avaluos'
              : tipo === 'padron'
                ? '/admin/patrimonio/padrones'
                : tipo === 'contrato'
                  ? '/admin/patrimonio/contratos'
                  : '/admin/patrimonio'
        }
      />
      <AvisoDiseno />

      <form onSubmit={guardar} className="space-y-4">
        <Panel titulo="1. Documentación" subtitulo="Cambia los campos de abajo">
          <div
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
            role="radiogroup"
            aria-label="Documentación"
          >
            {ORDEN_TIPOS.map((x) => {
              const I = TIPOS[x].icono;
              const sel = x === tipo;
              return (
                <button
                  key={x}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  disabled={!!existente && x !== tipo}
                  onClick={() => {
                    setTipo(x);
                    setDatos({});
                    setSubtipo('');
                    setArchivos([]);
                  }}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${sel ? 'border-primary bg-primary/5 dark:border-emerald-400' : 'border-stroke hover:bg-gray-light/60 dark:border-stroke-dark dark:hover:bg-white/5'}`}
                >
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${TIPOS[x].chip}`}>
                    <I className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-bold text-black dark:text-white">{TIPOS[x].titulo}</span>
                </button>
              );
            })}
          </div>
        </Panel>

        {simple ? (
          <Panel titulo={`2. Datos de ${t.titulo.toLowerCase()}`} subtitulo="Solo lo necesario">
            <div className="grid gap-4 sm:grid-cols-2">
              {tipo !== 'padron' && (
                <CampoFormulario etiqueta="Nombre" requerido className="sm:col-span-2">
                  <input
                    className="campo"
                    value={comunes.nombre}
                    onChange={(e) => set({ nombre: e.target.value })}
                    placeholder={
                      tipo === 'licencia'
                        ? 'Ej: Licencia de funcionamiento · Oficina central'
                        : 'Ej: Logotipo corporativo'
                    }
                  />
                </CampoFormulario>
              )}
              <CampoFormulario
                etiqueta={
                  tipo === 'licencia' ? 'Tipo de licencia' : tipo === 'padron' ? 'Tipo de producto' : 'Tipo de marca'
                }
                requerido
                ayuda={tipo === 'padron' ? 'Escríbelo libre: insecticidas, herbicidas…' : undefined}
                className={tipo === 'marca' ? 'sm:col-span-2' : ''}
              >
                {tipo === 'padron' ? (
                  <input
                    className="campo"
                    value={subtipo}
                    onChange={(e) => setSubtipo(e.target.value)}
                    disabled={!!existente}
                    placeholder="Ej: Insecticidas"
                    maxLength={60}
                  />
                ) : (
                  <select className="campo" value={subtipo} onChange={(e) => setSubtipo(e.target.value)}>
                    <option value="">Elegir…</option>
                    {opcionesSubtipo.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                )}
              </CampoFormulario>
              {nuevaLicencia && (
                <CampoFormulario etiqueta="Fecha de caducidad" requerido ayuda={`Se avisa ${t.aviso} días antes`}>
                  <input
                    type="date"
                    className="campo"
                    value={comunes.vence ?? ''}
                    onChange={(e) => set({ vence: e.target.value })}
                  />
                </CampoFormulario>
              )}
              {tipo === 'padron' && (
                <p className="rounded-xl border border-dashed border-stroke bg-gray-light/50 px-4 py-2.5 text-sm font-bold text-black dark:border-stroke-dark dark:bg-white/5 dark:text-white sm:col-span-2">
                  <span className="mr-2 text-[11px] font-normal text-body-color dark:text-body-color-dark">
                    Se llamará
                  </span>
                  {nombreArmado}
                </p>
              )}
              {padronExistente && (
                <p
                  role="note"
                  className="rounded-xl bg-amber-500/10 px-4 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-300 sm:col-span-2"
                >
                  Ya existe un padrón de “{padronExistente.subtipo}” ({padronExistente.codigo}): no se crea otro, se
                  renueva desde su detalle.
                </p>
              )}
            </div>
          </Panel>
        ) : esContrato ? null : (
          <Panel titulo="2. Datos generales" subtitulo="Los tienen todos los documentos">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-bold text-black dark:text-white">
                  Nombre <span className="font-normal text-body-color dark:text-body-color-dark">(se arma solo)</span>
                </span>
                <p className="rounded-xl border border-dashed border-stroke bg-gray-light/50 px-4 py-3 text-sm font-bold text-black dark:border-stroke-dark dark:bg-white/5 dark:text-white">
                  {nombreArmado}
                </p>
              </div>
              {!esAvaluo && (
                <>
                  <CampoFormulario etiqueta="Entidad o contraparte" requerido ayuda="Quién lo otorga, el arrendador…">
                    <input
                      className="campo"
                      value={comunes.entidad}
                      onChange={(e) => set({ entidad: e.target.value })}
                    />
                  </CampoFormulario>
                  <CampoFormulario etiqueta="Relacionado con" ayuda="Propiedad, oficina, marca…">
                    <input
                      className="campo"
                      value={comunes.relacionado}
                      onChange={(e) => set({ relacionado: e.target.value })}
                    />
                  </CampoFormulario>
                  <CampoFormulario etiqueta="Fecha de emisión">
                    <input
                      type="date"
                      className="campo"
                      value={comunes.emision ?? ''}
                      onChange={(e) => set({ emision: e.target.value })}
                    />
                  </CampoFormulario>
                  <CampoFormulario
                    etiqueta="Fecha de vencimiento"
                    ayuda={comunes.enTramite ? 'Un trámite aún no tiene fecha' : `Se avisa ${t.aviso} días antes`}
                  >
                    <input
                      type="date"
                      className="campo disabled:opacity-50"
                      disabled={comunes.enTramite}
                      value={comunes.enTramite ? '' : (comunes.vence ?? '')}
                      onChange={(e) => set({ vence: e.target.value })}
                    />
                  </CampoFormulario>
                </>
              )}
              <CampoFormulario etiqueta="Responsable" ayuda="Personal con rol Gerencia">
                <select
                  className="campo"
                  value={comunes.responsable}
                  onChange={(e) => set({ responsable: e.target.value })}
                >
                  {PERSONAL_GERENCIA.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </CampoFormulario>
              <div className="flex flex-col justify-end gap-3 sm:pb-1">
                {!esAvaluo && (
                  <div className="flex items-center justify-between gap-3 text-xs font-bold text-black dark:text-white">
                    Todavía está en trámite
                    <Interruptor
                      activo={comunes.enTramite}
                      onClick={() => set({ enTramite: !comunes.enTramite })}
                      etiqueta="En trámite"
                    />
                  </div>
                )}
              </div>
            </div>
          </Panel>
        )}

        {esAvaluo ? (
          <>
            <Panel
              titulo="3. Qué se evalúa y qué banco lo evalúa"
              subtitulo="El inmueble o lote sale de su propia lista"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <CampoFormulario etiqueta="Estado del avalúo" requerido className="sm:col-span-2">
                  <SegmentedSwitch<EstadoAvaluo>
                    aria-label="Estado del avalúo"
                    value={av.estado}
                    onChange={(v) => setAv({ ...av, estado: v })}
                    options={[
                      { value: 'EN_PROCESO', label: 'En proceso', icon: VscSync },
                      { value: 'EVALUADO', label: 'Ya evaluado', icon: VscCheck },
                    ]}
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="Inmueble o lote evaluado" requerido className="sm:col-span-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      className="campo min-w-[240px] flex-1"
                      value={av.inmuebleId}
                      onChange={(e) => setAv({ ...av, inmuebleId: Number(e.target.value) })}
                    >
                      <option value={0}>Elegir…</option>
                      {inmuebles.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.nombre} · {i.superficie}
                        </option>
                      ))}
                    </select>
                    <Boton type="button" variante="soft" icono={VscAdd} onClick={() => setModalInmueble(true)}>
                      Agregar inmueble
                    </Boton>
                  </div>
                  {inmSel && (
                    <div className="mt-2 flex items-center gap-3 rounded-xl border border-stroke p-2.5 dark:border-stroke-dark">
                      <FotoInmueble inmueble={inmSel} />
                      <span className="min-w-0 text-xs">
                        <span className="block truncate font-bold text-black dark:text-white">{inmSel.nombre}</span>
                        <span className="text-body-color dark:text-body-color-dark">
                          {inmSel.ubicacion} · {inmSel.superficie}
                        </span>
                      </span>
                    </div>
                  )}
                </CampoFormulario>
                <CampoFormulario etiqueta="Banco que evalúa" requerido>
                  <input
                    className="campo"
                    value={av.banco}
                    onChange={(e) => setAv({ ...av, banco: e.target.value })}
                    placeholder="Ej: Banco de ejemplo"
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="Fecha Tasación" requerido>
                  <input
                    type="date"
                    className="campo"
                    value={av.fechaTasacion}
                    onChange={(e) => setAv({ ...av, fechaTasacion: e.target.value })}
                  />
                </CampoFormulario>
              </div>
            </Panel>

            <Panel
              titulo="4. Resumen de valores"
              subtitulo={
                evaluado
                  ? 'Tal como aparece en el informe del banco: en Bs y en US$'
                  : 'Se llenan cuando llegue el informe (cambia el estado a "Ya evaluado")'
              }
            >
              <TablaValores
                modo="editar"
                valores={valores}
                tipoCambio={av.tipoCambio}
                bloqueado={!evaluado}
                onValor={cambiarValor}
                onTipoCambio={(x) => setAv({ ...av, tipoCambio: x })}
              />
              <p className="mt-2 text-[11px] text-body-color dark:text-body-color-dark">
                Al escribir un lado, el otro se calcula con el tipo de cambio; puedes corregirlo si el informe trae otro
                número.
              </p>
            </Panel>
          </>
        ) : simple ? null : (
          <Panel
            titulo={esContrato ? '2. Datos del contrato' : `3. Datos de ${t.titulo.toLowerCase()}`}
            subtitulo={esContrato ? undefined : `Solo ${t.plural.toLowerCase()} tienen estos campos`}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {campos.map((c) => (
                <CampoFormulario
                  key={c.clave}
                  etiqueta={c.etiqueta}
                  requerido={esContrato}
                  className={c.tipo === 'lugar' || c.clave === 'ubicacion' || c.tipo === 'foto' ? 'sm:col-span-2' : ''}
                >
                  {c.tipo === 'lugar' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <SegmentedSwitch
                        aria-label="Tipo de lugar"
                        options={TIPOS_LUGAR.map((x) => ({ value: x, label: x }))}
                        value={(datos[c.clave] || '') as string}
                        onChange={(v) => setDatos({ ...datos, [c.clave]: v })}
                      />
                      {datos[c.clave] === 'Otro' && (
                        <input
                          className="campo min-w-[180px] flex-1"
                          value={datos.tipo_otro ?? ''}
                          onChange={(e) => setDatos({ ...datos, tipo_otro: e.target.value })}
                          placeholder="¿Qué tipo de lugar?"
                          maxLength={40}
                        />
                      )}
                    </div>
                  ) : c.tipo === 'foto' ? (
                    datos.foto ? (
                      <div className="space-y-2">
                        <FotoInmueble inmueble={{ id: 3, nombre: 'Lugar alquilado', foto: true }} tam="lg" />
                        <Boton
                          type="button"
                          tamano="sm"
                          variante="secondary"
                          icono={VscTrash}
                          onClick={() => setDatos({ ...datos, foto: '' })}
                        >
                          Quitar imagen
                        </Boton>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDatos({ ...datos, foto: 'Sí' })}
                        className="flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-stroke p-6 text-center transition-colors hover:border-primary hover:bg-primary/5 dark:border-stroke-dark dark:hover:border-emerald-400"
                      >
                        <VscCloudUpload className="h-7 w-7 text-primary dark:text-white" />
                        <span className="text-xs font-bold text-black dark:text-white">Elegir imagen</span>
                      </button>
                    )
                  ) : c.tipo === 'factura' ? (
                    <SegmentedSwitch
                      aria-label="Con o sin factura"
                      options={[
                        { value: 'Con factura', label: 'Con factura' },
                        { value: 'Sin factura', label: 'Sin factura' },
                      ]}
                      value={(datos[c.clave] || 'Con factura') as 'Con factura' | 'Sin factura'}
                      onChange={(v) => setDatos({ ...datos, [c.clave]: v })}
                    />
                  ) : c.tipo === 'si_no' ? (
                    <select
                      className="campo"
                      value={datos[c.clave] ?? ''}
                      onChange={(e) => setDatos({ ...datos, [c.clave]: e.target.value })}
                    >
                      <option value="">Elegir…</option>
                      <option>Sí</option>
                      <option>No</option>
                    </select>
                  ) : (
                    <input
                      className="campo"
                      type={c.tipo === 'fecha' ? 'date' : c.tipo === 'numero' ? 'number' : 'text'}
                      inputMode={c.tipo === 'dinero' ? 'decimal' : undefined}
                      value={datos[c.clave] ?? ''}
                      onChange={(e) => setDatos({ ...datos, [c.clave]: e.target.value })}
                    />
                  )}
                </CampoFormulario>
              ))}
              {esContrato && (
                <CampoFormulario etiqueta="Fecha de caducidad" requerido>
                  <input
                    type="date"
                    className="campo"
                    value={comunes.vence ?? ''}
                    onChange={(e) => set({ vence: e.target.value })}
                  />
                </CampoFormulario>
              )}
            </div>
          </Panel>
        )}

        {!(renovableForm && existente) && (
          <Panel
            titulo={
              esAvaluo
                ? '5. PDF del avalúo'
                : simple
                  ? '3. PDF'
                  : tipo === 'contrato'
                    ? '3. PDF del contrato'
                    : '4. Archivos'
            }
            subtitulo={
              esAvaluo
                ? 'Solo el informe del banco (las fotos van en el inmueble) · almacenamiento privado'
                : simple || tipo === 'contrato'
                  ? renovableForm
                    ? 'El PDF inicial · las renovaciones se agregan después desde su detalle'
                    : 'Un solo PDF · almacenamiento privado'
                  : 'PDF o imágenes · hasta 20 MB cada uno · almacenamiento privado'
            }
          >
            <ZonaSubida
              archivos={archivos}
              onSubir={simularSubida}
              onQuitar={quitarArchivo}
              texto={
                esAvaluo || simple || tipo === 'contrato'
                  ? 'Arrastra el PDF aquí o toca para elegirlo'
                  : 'Arrastra aquí o toca para elegir'
              }
            />
          </Panel>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Boton type="button" variante="secondary" onClick={() => navegar(-1)}>
            Cancelar
          </Boton>
          <Boton type="submit" icono={VscSave}>
            Guardar
          </Boton>
        </div>
      </form>

      {modalInmueble && (
        <ModalInmueble
          siguienteId={Math.max(...inmuebles.map((i) => i.id)) + 1}
          onClose={() => setModalInmueble(false)}
          onAgregar={(i) => {
            setInmuebles((l) => [...l, i]);
            setAv((x) => ({ ...x, inmuebleId: i.id }));
            setModalInmueble(false);
            toast.info('Vista de diseño', 'El inmueble se agregó solo en esta pantalla.');
          }}
        />
      )}
    </div>
  );
};

export default DocumentoFormPage;
