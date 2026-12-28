import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  VscCloudDownload,
  VscEdit,
  VscEye,
  VscFileMedia,
  VscFilePdf,
  VscHistory,
  VscRefresh,
  VscArchive,
  VscCalendar,
  VscCloudUpload,
  VscHome,
  VscOrganization,
  VscAdd,
} from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { Boton, BotonIcono } from '../../components/ui/Boton';
import { Stepper } from '../../components/ui/Stepper/Stepper';
import { BarraProgreso, Panel } from '../../components/propiedades/graficos/GraficosProp';
import { ModalBase } from '../../components/ui/ModalBase';
import { useToast } from '../../contexts/ToastContext';
import { CampoFormulario } from '../../components/ui/CampoFormulario';
import { AvisoDiseno, BannerVigencia, EstadoDocPill, FotoInmueble } from '../../components/patrimonio/Comunes';
import { TablaValores, type ValoresTexto } from '../../components/patrimonio/TablaValores';
import { ZonaSubida } from '../../components/patrimonio/ZonaSubida';
import {
  TIPOS,
  VALORES_AVALUO,
  diasPara,
  docPorId,
  estadoDe,
  fechaCorta,
  inmuebleDe,
  tamano,
  tipoLugarDe,
  tcTexto,
  textoDias,
  type Archivo,
  type DocPatrimonio,
  type Renovacion,
} from '../../components/patrimonio/datos';

const Dato: React.FC<{ k: string; v: React.ReactNode }> = ({ k, v }) => (
  <div className="min-w-0">
    <dt className="text-[11px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">{k}</dt>
    <dd className="mt-0.5 break-words text-sm font-semibold text-black dark:text-white">{v || '—'}</dd>
  </div>
);

export const DocumentoDetallePage: React.FC = () => {
  const { id } = useParams();
  const navegar = useNavigate();
  const toast = useToast();
  const base = docPorId(id);
  const [visor, setVisor] = useState<Archivo | null>(null);
  const [renovaciones, setRenovaciones] = useState<Renovacion[]>(base?.renovaciones ?? []);
  const [modalRenovar, setModalRenovar] = useState(false);
  const [nueva, setNueva] = useState<{ fecha: string; monto: string; archivo: Archivo | null }>({
    fecha: '',
    monto: '',
    archivo: null,
  });
  useEffect(() => {
    document.title = `${base?.codigo ?? 'Documento'} | Patrimonio`;
  }, [base]);
  if (!base) return <Navigate to="/admin/patrimonio/documentos" replace />;
  const doc: DocPatrimonio = base.renovaciones
    ? {
        ...base,
        renovaciones,
        vence: renovaciones[0]?.fechaCaducidad ?? null,
        archivos: renovaciones.map((r) => r.archivo),
        datos: renovaciones[0]?.monto ? { ...base.datos, monto: renovaciones[0].monto } : base.datos,
      }
    : base;
  const esLicencia = doc.tipo === 'licencia';
  const esMarca = doc.tipo === 'marca';
  const esPadron = doc.tipo === 'padron';
  const esContrato = doc.tipo === 'contrato';
  const simple = esLicencia || esMarca || esPadron;
  const renovable = esLicencia || esPadron || esContrato;
  const haySidebar = !esMarca && !doc.avaluo;
  const registrarRenovacion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nueva.fecha || !nueva.archivo) return;
    setRenovaciones((r) => [
      {
        id: Math.max(0, ...r.map((x) => x.id)) + 1,
        fechaCaducidad: nueva.fecha,
        archivo: nueva.archivo as Archivo,
        registrada: new Date().toISOString().slice(0, 10),
        ...(esContrato && nueva.monto.trim() ? { monto: `Bs ${nueva.monto.trim()}` } : {}),
      },
      ...r,
    ]);
    setModalRenovar(false);
    setNueva({ fecha: '', monto: '', archivo: null });
    toast.info('Vista de diseño', 'La renovación se sumó solo en esta pantalla.');
  };

  const t = TIPOS[doc.tipo];
  const estado = estadoDe(doc);
  const ratio =
    doc.emision && doc.vence
      ? Math.min(
          1,
          Math.max(
            0,
            (Date.now() - new Date(`${doc.emision}T00:00:00`).getTime()) /
              (new Date(`${doc.vence}T00:00:00`).getTime() - new Date(`${doc.emision}T00:00:00`).getTime()),
          ),
        )
      : 0;
  const color = estado === 'VENCIDO' ? '#ef4444' : estado === 'POR_VENCER' ? '#f59e0b' : '#2f9e6e';
  const aviso = (txt: string) => toast.info('Vista de diseño', txt);
  const av = doc.avaluo;
  const inm = av ? inmuebleDe(av.inmuebleId) : undefined;
  const diasTasacion = av ? diasPara(av.fechaTasacion) : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo={doc.nombre}
        descripcion={`${doc.codigo} · ${t.titulo}`}
        icono={t.icono}
        regresarA={inm ? `/admin/patrimonio/inmueble/${inm.id}` : `/admin/patrimonio/${t.slug}`}
        acciones={
          <div className="flex flex-wrap items-center gap-2">
            {av ? (
              <Boton
                variante="secondary"
                icono={VscAdd}
                onClick={() => navegar(`/admin/patrimonio/nuevo?tipo=avaluo${inm ? `&inmueble=${inm.id}` : ''}`)}
              >
                Pedir nuevo avalúo
              </Boton>
            ) : esMarca ? null : (
              <Boton variante="secondary" icono={VscRefresh} onClick={() => setModalRenovar(true)}>
                Renovar
              </Boton>
            )}
            <Boton
              variante="secondary"
              icono={VscArchive}
              onClick={() =>
                aviso('Archivar lo saca de las listas y del Inicio, pero no se borra: se ve en “Archivados”.')
              }
            >
              Archivar
            </Boton>
            <Boton icono={VscEdit} onClick={() => navegar(`/admin/patrimonio/documento/${doc.id}/editar`)}>
              Editar
            </Boton>
          </div>
        }
      />
      <AvisoDiseno />

      {av ? (
        <section className="tarjeta p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <EstadoDocPill doc={doc} />
            </div>
            <p className="text-sm font-bold text-black dark:text-white">
              {av.fechaTasacion
                ? `Fecha Tasación: ${fechaCorta(av.fechaTasacion)} · ${textoDias(diasTasacion)}`
                : 'Sin Fecha Tasación'}
            </p>
          </div>
          <Stepper
            aria-label="Avance del avalúo"
            steps={[
              { id: 1, title: 'Solicitado', description: av.banco, status: 'done' },
              {
                id: 2,
                title: 'Tasación',
                description: 'Visita del tasador',
                meta: fechaCorta(av.fechaTasacion),
                status: av.fechaTasacion ? 'done' : 'current',
              },
              {
                id: 3,
                title: 'Informe recibido',
                description: 'PDF con los 5 valores',
                meta: av.fechaInforme ? fechaCorta(av.fechaInforme) : 'Pendiente',
                status: av.fechaInforme ? 'done' : av.fechaTasacion ? 'current' : 'pending',
              },
              {
                id: 4,
                title: 'Evaluado',
                description: 'Listo para usar',
                status: av.estado === 'EVALUADO' ? 'done' : 'pending',
              },
            ]}
          />
        </section>
      ) : esMarca ? null : (
        <BannerVigencia doc={doc}>
          {doc.emision && doc.vence && (
            <div className="mt-4">
              <BarraProgreso ratio={ratio} color={color} />
              <div className="mt-1.5 flex justify-between text-[11px] text-body-color dark:text-body-color-dark">
                <span>Emitido {fechaCorta(doc.emision)}</span>
                <span>{Math.round(ratio * 100)} % de la vigencia</span>
                <span>Vence {fechaCorta(doc.vence)}</span>
              </div>
            </div>
          )}
        </BannerVigencia>
      )}

      <div className={`grid gap-4 ${haySidebar ? 'lg:grid-cols-3' : ''}`}>
        <div className={`space-y-4 ${haySidebar ? 'lg:col-span-2' : ''}`}>
          {av && inm && (
            <Panel titulo="Qué se evaluó" derecha={<VscHome className="h-5 w-5 text-primary dark:text-white" />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-stroke p-4 dark:border-stroke-dark">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
                    Inmueble o lote
                  </p>
                  <FotoInmueble inmueble={inm} tam="lg" />
                  <p className="mt-3 text-sm font-bold text-black dark:text-white">{inm.nombre}</p>
                  <p className="text-xs text-body-color dark:text-body-color-dark">{inm.codigo}</p>
                  <p className="mt-1 text-xs text-black dark:text-white">
                    {inm.ubicacion} · <span className="font-bold">{inm.superficie}</span>
                  </p>
                </div>
                <div className="rounded-xl border border-stroke p-4 dark:border-stroke-dark">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
                    Banco que evalúa
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-bold text-black dark:text-white">
                    <VscOrganization className="h-4 w-4" /> {av.banco}
                  </p>
                  <p className="mt-2 text-xs text-black dark:text-white">
                    {av.fechaInforme ? (
                      <>
                        Informe recibido el <span className="font-bold">{fechaCorta(av.fechaInforme)}</span>
                      </>
                    ) : (
                      'Esperando el informe'
                    )}
                  </p>
                </div>
              </div>
            </Panel>
          )}

          {av && (
            <Panel
              titulo="Resumen de valores"
              subtitulo={av.estado === 'EVALUADO' ? undefined : 'Se llenan cuando llegue el informe'}
              derecha={
                av.estado !== 'EVALUADO' ? (
                  <Boton
                    tamano="sm"
                    variante="soft"
                    onClick={() =>
                      aviso('Aquí se registrarán los 5 valores y el tipo de cambio cuando llegue el informe.')
                    }
                  >
                    Registrar informe
                  </Boton>
                ) : undefined
              }
            >
              <TablaValores
                modo="ver"
                pendiente={av.estado !== 'EVALUADO'}
                tipoCambio={tcTexto(av.tipoCambio)}
                valores={
                  Object.fromEntries(
                    VALORES_AVALUO.map((v) => [
                      v.clave,
                      {
                        bs: av.valores[v.clave]?.bs != null ? String(av.valores[v.clave].bs) : '',
                        usd: av.valores[v.clave]?.usd != null ? String(av.valores[v.clave].usd) : '',
                      },
                    ]),
                  ) as ValoresTexto
                }
              />
            </Panel>
          )}

          {!av && !simple && !esContrato && (
            <Panel titulo="Datos generales">
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Dato k="Código" v={doc.codigo} />
                <Dato k="Entidad o contraparte" v={doc.entidad} />
                <Dato k="Relacionado con" v={doc.relacionado} />
                <Dato k="Fecha de emisión" v={fechaCorta(doc.emision)} />
                <Dato k="Fecha de vencimiento" v={fechaCorta(doc.vence)} />
                <Dato k="Responsable" v={doc.responsable} />
              </dl>
            </Panel>
          )}

          {!av && !simple && (
            <Panel titulo={`Datos de ${t.titulo.toLowerCase()}`}>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {t.campos.map((c) => (
                  <Dato
                    key={c.clave}
                    k={c.clave === 'monto' ? 'Monto vigente' : c.etiqueta}
                    v={
                      c.tipo === 'fecha' && doc.datos[c.clave] ? (
                        fechaCorta(doc.datos[c.clave])
                      ) : c.tipo === 'lugar' ? (
                        tipoLugarDe(doc.datos)
                      ) : c.tipo === 'foto' ? (
                        <FotoInmueble inmueble={{ id: doc.id, nombre: doc.nombre, foto: !!doc.datos.foto }} tam="lg" />
                      ) : (
                        doc.datos[c.clave]
                      )
                    }
                  />
                ))}
              </dl>
            </Panel>
          )}

          {esMarca && (
            <Panel titulo="Datos de la marca">
              <dl className="grid gap-4 sm:grid-cols-3">
                <Dato k="Código" v={doc.codigo} />
                <Dato k="Nombre" v={doc.nombre} />
                <Dato k="Tipo" v={doc.subtipo} />
              </dl>
            </Panel>
          )}

          {renovable && (
            <Panel
              titulo="Renovaciones"
              subtitulo="Las anteriores quedan guardadas"
              derecha={
                <Boton tamano="sm" variante="soft" icono={VscRefresh} onClick={() => setModalRenovar(true)}>
                  Renovar
                </Boton>
              }
            >
              <dl className={`mb-4 grid gap-4 ${esContrato ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
                {!esContrato && <Dato k={esPadron ? 'Tipo de producto' : 'Tipo'} v={doc.subtipo} />}
                <Dato k="Renovaciones" v={String(renovaciones.length)} />
                <Dato k="Caducidad vigente" v={fechaCorta(doc.vence)} />
              </dl>
              <ol className="relative space-y-3 border-l border-stroke pl-5 dark:border-stroke-dark">
                {renovaciones.map((r, i) => {
                  return (
                    <li key={r.id} className="relative">
                      <span
                        className={`absolute -left-[1.6rem] top-3 h-2.5 w-2.5 rounded-full ring-4 ring-white dark:ring-[#2C2C2C] ${i === 0 ? 'bg-primary dark:bg-emerald-400' : 'bg-gray-300 dark:bg-gray-600'}`}
                      />
                      <div className="flex items-center gap-3 rounded-xl border border-stroke p-3 dark:border-stroke-dark">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
                          <VscFilePdf className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-black dark:text-white">
                            Caduca {fechaCorta(r.fechaCaducidad)}
                            {i === 0 ? ' · vigente' : ''}
                          </p>
                          <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
                            {r.archivo.nombre} · registrada el {fechaCorta(r.registrada)}
                            {r.monto ? ` · monto ${r.monto}` : ''}
                          </p>
                        </div>
                        <BotonIcono icono={VscEye} etiqueta="Ver" tono="info" onClick={() => setVisor(r.archivo)} />
                        <BotonIcono
                          icono={VscCloudDownload}
                          etiqueta="Descargar"
                          tono="neutro"
                          onClick={() => aviso('Aquí se descargará el archivo y quedará anotado quién lo bajó.')}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Panel>
          )}

          {!renovable && (
            <Panel
              titulo={av ? 'PDF del avalúo' : simple ? 'PDF' : 'Archivos'}
              derecha={
                <Boton
                  tamano="sm"
                  variante="soft"
                  icono={VscCloudUpload}
                  onClick={() => aviso('Aquí se subirá el PDF o la imagen a un almacenamiento privado.')}
                >
                  Subir archivo
                </Boton>
              }
            >
              {doc.archivos.length === 0 && (
                <p className="rounded-xl border border-dashed border-stroke px-4 py-6 text-center text-xs text-body-color dark:border-stroke-dark dark:text-body-color-dark">
                  {av ? 'Cuando llegue el informe, sube aquí el PDF completo del avalúo.' : 'Todavía no hay archivos.'}
                </p>
              )}
              <ul className="space-y-2">
                {doc.archivos.map((a) => (
                  <li
                    key={a.nombre}
                    className="flex items-center gap-3 rounded-xl border border-stroke p-3 dark:border-stroke-dark"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${a.formato === 'PDF' ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-sky-500/10 text-sky-600 dark:text-sky-400'}`}
                    >
                      {a.formato === 'PDF' ? <VscFilePdf className="h-5 w-5" /> : <VscFileMedia className="h-5 w-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-black dark:text-white">{a.nombre}</p>
                      <p className="text-[11px] text-body-color dark:text-body-color-dark">
                        {a.formato} · {tamano(a.kb)}
                        {a.paginas ? ` · ${a.paginas} ${a.paginas === 1 ? 'página' : 'páginas'}` : ''}
                      </p>
                    </div>
                    <BotonIcono icono={VscEye} etiqueta="Ver" tono="info" onClick={() => setVisor(a)} />
                    <BotonIcono
                      icono={VscCloudDownload}
                      etiqueta="Descargar"
                      tono="neutro"
                      onClick={() => aviso('Aquí se descargará el archivo y quedará anotado quién lo bajó.')}
                    />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        {haySidebar && (
          <div className="space-y-4">
            {!av && !esMarca && (
              <Panel
                titulo="Aviso de vencimiento"
                derecha={<VscCalendar className="h-5 w-5 text-primary dark:text-white" />}
              >
                <p className="font-titulo text-2xl font-bold text-black dark:text-white">
                  {t.aviso} <span className="text-sm font-bold">días antes</span>
                </p>
              </Panel>
            )}

            {!simple && !av && !esContrato && (
              <Panel
                titulo="Historial de versiones"
                derecha={<VscHistory className="h-5 w-5 text-primary dark:text-white" />}
              >
                <ol className="relative space-y-4 border-l border-stroke pl-5 dark:border-stroke-dark">
                  {doc.versiones.map((v, i) => (
                    <li key={v.version} className="relative">
                      <span
                        className={`absolute -left-[1.6rem] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white dark:ring-[#2C2C2C] ${i === 0 ? 'bg-primary dark:bg-emerald-400' : 'bg-gray-300 dark:bg-gray-600'}`}
                      />
                      <p className="text-xs font-bold text-black dark:text-white">
                        {v.version}
                        {i === 0 ? ' · actual' : ''}
                      </p>
                      <p className="text-[11px] text-body-color dark:text-body-color-dark">{v.nota}</p>
                      <p className="text-[10px] text-body-color dark:text-body-color-dark">
                        {fechaCorta(v.fecha)} · {v.por}
                      </p>
                    </li>
                  ))}
                </ol>
              </Panel>
            )}
          </div>
        )}
      </div>

      <ModalBase
        isOpen={modalRenovar}
        titulo={`Renovar ${t.titulo.toLowerCase()}`}
        subtitulo="Se suma como una renovación nueva; la anterior se conserva"
        icono={VscRefresh}
        onClose={() => setModalRenovar(false)}
        onSubmit={registrarRenovacion}
        pie={
          <>
            <Boton type="button" variante="secondary" onClick={() => setModalRenovar(false)}>
              Cancelar
            </Boton>
            <Boton type="submit" disabled={!nueva.fecha || !nueva.archivo}>
              Guardar
            </Boton>
          </>
        }
      >
        <CampoFormulario etiqueta="Nueva fecha de caducidad" requerido>
          <input
            type="date"
            className="campo"
            value={nueva.fecha}
            onChange={(e) => setNueva({ ...nueva, fecha: e.target.value })}
          />
        </CampoFormulario>
        {esContrato && (
          <CampoFormulario etiqueta="Monto (Bs)">
            <input
              className="campo"
              inputMode="decimal"
              value={nueva.monto}
              onChange={(e) => setNueva({ ...nueva, monto: e.target.value })}
              placeholder={doc.datos.monto?.replace('Bs ', '')}
            />
          </CampoFormulario>
        )}
        <CampoFormulario etiqueta={esContrato ? 'PDF del contrato renovado' : 'PDF de la renovación'} requerido>
          <ZonaSubida
            archivos={nueva.archivo ? [nueva.archivo] : []}
            onSubir={() =>
              setNueva({
                ...nueva,
                archivo: { nombre: `renovacion-${renovaciones.length + 1}.pdf`, formato: 'PDF', kb: 700, paginas: 1 },
              })
            }
            onQuitar={() => setNueva({ ...nueva, archivo: null })}
          />
        </CampoFormulario>
      </ModalBase>

      <ModalBase
        isOpen={!!visor}
        titulo={visor?.nombre ?? ''}
        subtitulo="Así se verá el archivo dentro del sistema"
        icono={visor?.formato === 'PDF' ? VscFilePdf : VscFileMedia}
        ancho="xl"
        onClose={() => setVisor(null)}
        pie={
          <Boton variante="secondary" onClick={() => setVisor(null)}>
            Cerrar
          </Boton>
        }
      >
        <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-stroke bg-gray-light/50 text-center dark:border-stroke-dark dark:bg-white/5">
          <VscFilePdf className="h-12 w-12 text-body-color stroke-1 dark:text-body-color-dark" />
          <p className="text-xs font-bold text-black dark:text-white">Aquí se mostrará el documento</p>
          <p className="max-w-xs text-[11px] text-body-color dark:text-body-color-dark">
            Con marca de agua con el nombre de quien lo abre y sin botón de imprimir.
          </p>
        </div>
      </ModalBase>
    </div>
  );
};

export default DocumentoDetallePage;
