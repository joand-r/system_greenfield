import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { VscCheck, VscEye, VscFile, VscGraph, VscHome, VscSync } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { BotonNuevo } from '../../components/ui/Boton';
import { TablaDatos, BotonFila, EstadoPill, type Columna, BotonEditar } from '../../components/ui/TablaDatos';
import { TarjetasFiltro, type OpcionResumen } from '../../components/ui/TarjetasFiltro';
import { useToast } from '../../contexts/ToastContext';
import { AvisoDiseno, FotoInmueble } from '../../components/patrimonio/Comunes';
import { ModalInmueble } from '../../components/patrimonio/ModalInmueble';
import {
  DOCUMENTOS,
  INMUEBLES,
  dinero,
  dineroUsd,
  fechaCorta,
  type DocPatrimonio,
  type Inmueble,
} from '../../components/patrimonio/datos';

type Situacion = 'EVALUADO' | 'EN_PROCESO' | 'SIN';
type Filtro = '' | Situacion;

export const InmueblesPage: React.FC = () => {
  const navegar = useNavigate();
  const toast = useToast();
  const [lista, setLista] = useState<Inmueble[]>(INMUEBLES);
  const [modal, setModal] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>('');
  useEffect(() => {
    document.title = 'Avalúos | Patrimonio';
  }, []);

  const avaluosDe = (i: Inmueble): DocPatrimonio[] =>
    DOCUMENTOS.filter((d) => d.avaluo?.inmuebleId === i.id).sort((a, b) =>
      (b.avaluo?.fechaTasacion ?? '').localeCompare(a.avaluo?.fechaTasacion ?? ''),
    );
  const situacion = (i: Inmueble): Situacion => {
    const a = avaluosDe(i);
    return a.length === 0 ? 'SIN' : a.some((d) => d.avaluo?.estado === 'EN_PROCESO') ? 'EN_PROCESO' : 'EVALUADO';
  };
  const ultimoEvaluado = (i: Inmueble) => avaluosDe(i).find((d) => d.avaluo?.estado === 'EVALUADO');

  const cuenta = (s: Situacion) => lista.filter((i) => situacion(i) === s).length;
  const filas = useMemo(() => (filtro ? lista.filter((i) => situacion(i) === filtro) : lista), [lista, filtro]);
  const opciones: OpcionResumen<Filtro>[] = [
    { valor: '', titulo: 'Todos', icono: VscHome, tono: 'primario', cuenta: lista.length },
    { valor: 'EVALUADO', titulo: 'Evaluados', icono: VscCheck, tono: 'ok', cuenta: cuenta('EVALUADO') },
    { valor: 'EN_PROCESO', titulo: 'En proceso', icono: VscSync, tono: 'info', cuenta: cuenta('EN_PROCESO') },
    {
      valor: 'SIN',
      titulo: 'Sin avalúo',
      icono: VscFile,
      tono: 'neutro',
      cuenta: cuenta('SIN'),
      detalle: cuenta('SIN') ? 'por pedir' : undefined,
    },
  ];

  const columnas: Columna<Inmueble>[] = [
    {
      titulo: 'Inmueble o lote',
      render: (i) => (
        <div className="flex items-center gap-3">
          <FotoInmueble inmueble={i} />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-black dark:text-white">{i.nombre}</p>
            <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
              {i.ubicacion} · {i.superficie}
            </p>
          </div>
        </div>
      ),
    },
    {
      titulo: 'Último avalúo',
      ocultarMovil: true,
      render: (i) => {
        const u = avaluosDe(i)[0];
        return u ? (
          <div>
            <p className="text-xs font-semibold text-black dark:text-white">
              {fechaCorta(u.avaluo?.fechaTasacion ?? null)}
            </p>
            <p className="text-[11px] text-body-color dark:text-body-color-dark">{u.avaluo?.banco}</p>
          </div>
        ) : (
          <span className="text-xs text-body-color dark:text-body-color-dark">—</span>
        );
      },
    },
    {
      titulo: 'Valor comercial',
      derecha: true,
      render: (i) => {
        const c = ultimoEvaluado(i)?.avaluo?.valores.comercial;
        return c ? (
          <div>
            <p className="text-xs font-bold text-black dark:text-white">{dinero(c.bs ?? 0)}</p>
            <p className="text-[11px] text-body-color dark:text-body-color-dark">{dineroUsd(c.usd)}</p>
          </div>
        ) : (
          <span className="text-xs text-body-color dark:text-body-color-dark">—</span>
        );
      },
    },
    {
      titulo: 'Avalúos',
      ocultarMovil: true,
      render: (i) => <span className="text-xs font-bold text-black dark:text-white">{avaluosDe(i).length}</span>,
    },
    {
      titulo: 'Estado',
      render: (i) => {
        const s = situacion(i);
        return (
          <EstadoPill tono={s === 'EVALUADO' ? 'ok' : s === 'EN_PROCESO' ? 'info' : 'neutro'}>
            {s === 'EVALUADO' ? 'Evaluado' : s === 'EN_PROCESO' ? 'En proceso' : 'Sin avalúo'}
          </EstadoPill>
        );
      },
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo="Avalúos"
        descripcion="Un inmueble por fila, con su último avalúo. Ábrelo para ver todos los anteriores."
        icono={VscGraph}
        regresarA="/admin/patrimonio"
        acciones={
          <div className="flex flex-wrap items-center gap-2">
            <BotonNuevo onClick={() => setModal(true)}>Nuevo inmueble</BotonNuevo>
            <Link to="/admin/patrimonio/nuevo?tipo=avaluo">
              <BotonNuevo>Nuevo avalúo</BotonNuevo>
            </Link>
          </div>
        }
      />
      <AvisoDiseno />
      <TarjetasFiltro<Filtro>
        opciones={opciones}
        valor={filtro}
        onChange={setFiltro}
        etiqueta="Filtrar por estado del avalúo"
      />
      <TablaDatos<Inmueble>
        filas={filas}
        columnas={columnas}
        clave={(i) => i.id}
        busqueda={(i) =>
          `${i.nombre} ${i.codigo} ${i.ubicacion} ${avaluosDe(i)
            .map((d) => d.avaluo?.banco)
            .join(' ')}`
        }
        placeholder="Buscar inmueble, lote, ubicación o banco..."
        nombre="inmuebles"
        iconoVacio={VscHome}
        onFila={(i) => navegar(`/admin/patrimonio/inmueble/${i.id}`)}
        acciones={(i) => (
          <>
            <BotonFila
              icono={VscEye}
              titulo="Ver avalúos"
              tono="info"
              onClick={() => navegar(`/admin/patrimonio/inmueble/${i.id}`)}
            />
            <BotonEditar
              titulo="Editar inmueble"
              onClick={() => toast.info('Vista de diseño', 'Aquí se editará el inmueble.')}
            />
          </>
        )}
      />
      {modal && (
        <ModalInmueble
          siguienteId={Math.max(...lista.map((i) => i.id)) + 1}
          onClose={() => setModal(false)}
          onAgregar={(i) => {
            setLista((l) => [...l, i]);
            setModal(false);
          }}
        />
      )}
    </div>
  );
};

export default InmueblesPage;
