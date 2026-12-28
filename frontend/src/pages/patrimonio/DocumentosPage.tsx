import React, { useEffect, useMemo } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import {
  VscAdd,
  VscArchive,
  VscBriefcase,
  VscCheck,
  VscEye,
  VscFile,
  VscWarning,
  VscClose,
  VscCloudUpload,
} from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { Boton } from '../../components/ui/Boton';
import { TablaDatos, BotonFila, type Columna, type TonoFila, BotonEditar } from '../../components/ui/TablaDatos';
import { TarjetasFiltro, type OpcionResumen } from '../../components/ui/TarjetasFiltro';
import { AvisoDiseno, EstadoDocPill, IconoTipo } from '../../components/patrimonio/Comunes';
import { CeldaCaducidad } from '../../components/patrimonio/CeldaCaducidad';
import {
  DOCUMENTOS,
  ESTADOS,
  ORDEN_TIPOS,
  TIPOS,
  diasPara,
  dinero,
  dineroUsd,
  estadoDe,
  fechaCorta,
  inmuebleDe,
  textoDias,
  tipoDeSlug,
  type DocPatrimonio,
  type EstadoDoc,
} from '../../components/patrimonio/datos';

type Filtro = '' | EstadoDoc;

const EXTRA: Record<string, { clave: string; titulo: string }[]> = {
  contrato: [
    { clave: 'monto', titulo: 'Monto' },
    { clave: 'ubicacion', titulo: 'Ubicación' },
  ],
};

const tonoFila = (d: DocPatrimonio): TonoFila => ESTADOS[estadoDe(d)].tono;

export const DocumentosPage: React.FC = () => {
  const { lista } = useParams();
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const tipo = lista === 'documentos' ? undefined : tipoDeSlug(lista);
  const filtro = (params.get('estado') ?? '') as Filtro;

  useEffect(() => {
    document.title = `${tipo ? TIPOS[tipo].plural : 'Todos los documentos'} | Patrimonio`;
  }, [tipo]);

  const base = useMemo(() => DOCUMENTOS.filter((d) => (tipo ? d.tipo === tipo : true)), [tipo]);
  const cuenta = (e: EstadoDoc) => base.filter((d) => estadoDe(d) === e).length;
  const filas = useMemo(
    () => (filtro ? base.filter((d) => estadoDe(d) === filtro) : base.filter((d) => estadoDe(d) !== 'ARCHIVADO')),
    [base, filtro],
  );
  const archivados = cuenta('ARCHIVADO');
  const total = base.filter((d) => estadoDe(d) !== 'ARCHIVADO').length;
  const en30 = base.filter((d) => {
    const x = diasPara(d.vence);
    return x !== null && x >= 0 && x <= 30;
  }).length;

  if (lista !== 'documentos' && !tipo) return <Navigate to="/admin/patrimonio" replace />;

  const esAvaluo = tipo === 'avaluo';
  const esMarca = tipo === 'marca';
  const simple = tipo === 'padron' || tipo === 'licencia' || esMarca;
  const opciones: OpcionResumen<Filtro>[] = esAvaluo
    ? [
        { valor: '', titulo: 'Todos', icono: VscFile, tono: 'primario', cuenta: total },
        { valor: 'VIGENTE', titulo: 'Evaluados', icono: VscCheck, tono: 'ok', cuenta: cuenta('VIGENTE') },
        {
          valor: 'EN_TRAMITE',
          titulo: 'En proceso',
          icono: VscCloudUpload,
          tono: 'info',
          cuenta: cuenta('EN_TRAMITE'),
          detalle: cuenta('EN_TRAMITE') ? 'esperando informe' : undefined,
        },
      ]
    : [
        { valor: '', titulo: 'Todos', icono: VscFile, tono: 'primario', cuenta: total },
        { valor: 'VIGENTE', titulo: 'Vigentes', icono: VscCheck, tono: 'ok', cuenta: cuenta('VIGENTE') },
        {
          valor: 'POR_VENCER',
          titulo: 'Por vencer',
          icono: VscWarning,
          tono: 'aviso',
          cuenta: cuenta('POR_VENCER'),
          detalle: en30 ? `${en30} en 30 días` : undefined,
        },
        { valor: 'VENCIDO', titulo: 'Vencidos', icono: VscClose, tono: 'peligro', cuenta: cuenta('VENCIDO') },
        ...(simple
          ? []
          : [
              {
                valor: 'EN_TRAMITE' as const,
                titulo: 'En trámite',
                icono: VscCloudUpload,
                tono: 'info' as const,
                cuenta: cuenta('EN_TRAMITE'),
              },
            ]),
        ...(archivados
          ? [
              {
                valor: 'ARCHIVADO' as const,
                titulo: 'Archivados',
                icono: VscArchive,
                tono: 'neutro' as const,
                cuenta: archivados,
              },
            ]
          : []),
      ];

  const cambiar = (v: Filtro) => {
    const p = new URLSearchParams(params);
    if (v) p.set('estado', v);
    else p.delete('estado');
    setParams(p, { replace: true });
  };

  const columnas: Columna<DocPatrimonio>[] = [
    {
      titulo: 'Documento',
      render: (d) => (
        <div className="flex items-center gap-3">
          <IconoTipo tipo={d.tipo} />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-black dark:text-white">{d.nombre}</p>
            <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
              {d.codigo}
              {!tipo && ` · ${TIPOS[d.tipo].titulo}`}
            </p>
          </div>
        </div>
      ),
    },
    ...(esAvaluo
      ? [
          {
            titulo: 'Inmueble o lote',
            ocultarMovil: true,
            render: (d: DocPatrimonio) => {
              const i = inmuebleDe(d.avaluo?.inmuebleId);
              return (
                <div>
                  <p className="text-xs font-semibold text-black dark:text-white">{i?.nombre ?? '—'}</p>
                  <p className="text-[11px] text-body-color dark:text-body-color-dark">
                    {i ? `${i.ubicacion} · ${i.superficie}` : ''}
                  </p>
                </div>
              );
            },
          } as Columna<DocPatrimonio>,
          {
            titulo: 'Banco',
            ocultarMovil: true,
            render: (d: DocPatrimonio) => (
              <span className="text-xs font-semibold text-black dark:text-white">{d.avaluo?.banco}</span>
            ),
          } as Columna<DocPatrimonio>,
          {
            titulo: 'Valor comercial',
            derecha: true,
            render: (d: DocPatrimonio) => {
              const c = d.avaluo?.valores.comercial;
              return d.avaluo?.estado === 'EVALUADO' && c ? (
                <div>
                  <p className="text-xs font-bold text-black dark:text-white">{dinero(c.bs ?? 0)}</p>
                  <p className="text-[11px] text-body-color dark:text-body-color-dark">{dineroUsd(c.usd)}</p>
                </div>
              ) : (
                <span className="text-xs text-body-color dark:text-body-color-dark">—</span>
              );
            },
          } as Columna<DocPatrimonio>,
        ]
      : tipo === 'padron'
        ? []
        : tipo === 'licencia'
          ? [
              {
                titulo: 'Tipo',
                ocultarMovil: true,
                render: (d: DocPatrimonio) => <span className="text-xs">{d.subtipo}</span>,
              } as Columna<DocPatrimonio>,
            ]
          : esMarca
            ? [
                {
                  titulo: 'Tipo',
                  render: (d: DocPatrimonio) => (
                    <span className="text-xs font-semibold text-black dark:text-white">{d.subtipo}</span>
                  ),
                } as Columna<DocPatrimonio>,
              ]
            : tipo
              ? EXTRA[tipo].map((e): Columna<DocPatrimonio> => ({
                  titulo: e.titulo,
                  ocultarMovil: true,
                  render: (d) => <span className="text-xs">{d.datos[e.clave] || '—'}</span>,
                }))
              : [
                  {
                    titulo: 'Relacionado con',
                    ocultarMovil: true,
                    render: (d: DocPatrimonio) => <span className="text-xs">{d.relacionado}</span>,
                  } as Columna<DocPatrimonio>,
                ]),
    ...(simple
      ? []
      : [
          {
            titulo: 'Responsable',
            ocultarMovil: true,
            render: (d: DocPatrimonio) => <span className="text-xs">{d.responsable || '—'}</span>,
          } as Columna<DocPatrimonio>,
        ]),
    {
      titulo: esAvaluo ? 'Fecha Tasación' : simple || tipo === 'contrato' ? 'Caduca' : 'Vence',
      render: (d) => {
        if (d.tipo === 'marca') return <span className="text-xs text-body-color dark:text-body-color-dark">—</span>;
        if (esAvaluo) {
          const f = d.avaluo?.fechaTasacion ?? null;
          return (
            <div>
              <p className="text-xs font-semibold text-black dark:text-white">{fechaCorta(f)}</p>
              <p className="text-[11px] text-body-color dark:text-body-color-dark">
                {textoDias(diasPara(f)).replace('en ', 'en ')}
              </p>
            </div>
          );
        }
        return <CeldaCaducidad vence={d.vence} aviso={TIPOS[d.tipo].aviso} />;
      },
    },
    ...(tipo === 'padron' || tipo === 'licencia' || tipo === 'contrato'
      ? []
      : [
          {
            titulo: esAvaluo || simple ? 'PDF' : 'Archivos',
            ocultarMovil: true,
            render: (d: DocPatrimonio) => (
              <span className="inline-flex items-center gap-1 text-xs">
                <VscFile className="h-3.5 w-3.5" /> {d.archivos.length}
              </span>
            ),
          } as Columna<DocPatrimonio>,
        ]),
    ...(esMarca
      ? []
      : [
          {
            titulo: 'Estado',
            render: (d: DocPatrimonio) => (
              <div className="flex flex-wrap items-center gap-1.5">
                {d.tipo === 'marca' ? (
                  <span className="text-[11px] text-body-color dark:text-body-color-dark">Sin estado</span>
                ) : (
                  <EstadoDocPill doc={d} />
                )}
              </div>
            ),
          } as Columna<DocPatrimonio>,
        ]),
  ];

  const titulo = tipo ? TIPOS[tipo].plural : 'Todos los documentos';
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo={titulo}
        descripcion={tipo ? TIPOS[tipo].descripcion : 'Todos los documentos del patrimonio, de cualquier tipo.'}
        icono={tipo ? TIPOS[tipo].icono : VscBriefcase}
        regresarA="/admin/patrimonio"
        acciones={
          <Link to={`/admin/patrimonio/nuevo${tipo ? `?tipo=${tipo}` : ''}`}>
            <Boton icono={VscAdd}>{tipo ? `Agregar ${TIPOS[tipo].titulo.toLowerCase()}` : 'Agregar documento'}</Boton>
          </Link>
        }
      />
      <AvisoDiseno />
      {!esMarca && (
        <TarjetasFiltro<Filtro> opciones={opciones} valor={filtro} onChange={cambiar} etiqueta="Filtrar por estado" />
      )}
      <TablaDatos<DocPatrimonio>
        filas={filas}
        columnas={columnas}
        clave={(d) => d.id}
        busqueda={(d) =>
          `${d.nombre} ${d.codigo} ${d.entidad} ${d.relacionado} ${d.subtipo ?? ''} ${Object.values(d.datos).join(' ')} ${d.avaluo ? `${d.avaluo.banco} ${inmuebleDe(d.avaluo.inmuebleId)?.nombre ?? ''}` : ''}`
        }
        placeholder={
          tipo ? `Buscar ${TIPOS[tipo].plural.toLowerCase()}...` : 'Buscar por nombre, código, entidad o número...'
        }
        nombre="documentos"
        iconoVacio={VscFile}
        vacio="No hay documentos con ese filtro."
        colorFila={esMarca ? undefined : tonoFila}
        onFila={(d) => navegar(`/admin/patrimonio/documento/${d.id}`)}
        barra={
          !tipo ? (
            <select
              className="campo w-auto min-w-[180px]"
              aria-label="Documentación"
              value=""
              onChange={(e) =>
                e.target.value && navegar(`/admin/patrimonio/${TIPOS[e.target.value as keyof typeof TIPOS].slug}`)
              }
            >
              <option value="">Ir a una documentación…</option>
              {ORDEN_TIPOS.map((t) => (
                <option key={t} value={t}>
                  {TIPOS[t].plural}
                </option>
              ))}
            </select>
          ) : undefined
        }
        acciones={(d) => (
          <>
            <BotonFila
              icono={VscEye}
              titulo="Ver"
              tono="info"
              onClick={() => navegar(`/admin/patrimonio/documento/${d.id}`)}
            />
            <BotonEditar titulo="Editar" onClick={() => navegar(`/admin/patrimonio/documento/${d.id}/editar`)} />
          </>
        )}
      />
    </div>
  );
};

export default DocumentosPage;
