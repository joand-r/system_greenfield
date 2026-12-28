import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { VscBook, VscCheck, VscClose, VscEye, VscFile, VscRefresh, VscWarning } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { BotonNuevo } from '../../components/ui/Boton';
import { TablaDatos, BotonFila, EstadoPill, type Columna, type TonoFila } from '../../components/ui/TablaDatos';
import { TarjetasFiltro, type OpcionResumen } from '../../components/ui/TarjetasFiltro';
import { AvisoDiseno, IconoTipo } from '../../components/patrimonio/Comunes';
import { CeldaCaducidad } from '../../components/patrimonio/CeldaCaducidad';
import {
  DOCUMENTOS,
  ESTADOS,
  TIPOS,
  estadoDe,
  type DocPatrimonio,
  type EstadoDoc,
} from '../../components/patrimonio/datos';

type Filtro = '' | 'VIGENTE' | 'POR_VENCER' | 'VENCIDO';

export const PadronesPage: React.FC = () => {
  const navegar = useNavigate();
  const [filtro, setFiltro] = useState<Filtro>('');
  useEffect(() => {
    document.title = 'Padrones | Patrimonio';
  }, []);

  const todas = useMemo(() => DOCUMENTOS.filter((d) => d.tipo === 'padron' && estadoDe(d) !== 'ARCHIVADO'), []);
  const cuenta = (e: EstadoDoc) => todas.filter((d) => estadoDe(d) === e).length;
  const filas = filtro ? todas.filter((d) => estadoDe(d) === filtro) : todas;
  const opciones: OpcionResumen<Filtro>[] = [
    { valor: '', titulo: 'Todos', icono: VscFile, tono: 'primario', cuenta: todas.length },
    { valor: 'VIGENTE', titulo: 'Vigentes', icono: VscCheck, tono: 'ok', cuenta: cuenta('VIGENTE') },
    { valor: 'POR_VENCER', titulo: 'Por vencer', icono: VscWarning, tono: 'aviso', cuenta: cuenta('POR_VENCER') },
    { valor: 'VENCIDO', titulo: 'Vencidos', icono: VscClose, tono: 'peligro', cuenta: cuenta('VENCIDO') },
  ];
  const abrir = (d: DocPatrimonio) => navegar(`/admin/patrimonio/documento/${d.id}`);

  const columnas: Columna<DocPatrimonio>[] = [
    {
      titulo: 'Tipo de producto',
      render: (d) => (
        <div className="flex items-center gap-3">
          <IconoTipo tipo="padron" />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-black dark:text-white">{d.subtipo}</p>
            <p className="text-[11px] text-body-color dark:text-body-color-dark">{d.codigo}</p>
          </div>
        </div>
      ),
    },
    { titulo: 'Caduca', render: (d) => <CeldaCaducidad vence={d.vence} aviso={TIPOS.padron.aviso} /> },
    {
      titulo: 'Estado',
      render: (d) => <EstadoPill tono={ESTADOS[estadoDe(d)].tono}>{ESTADOS[estadoDe(d)].texto}</EstadoPill>,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo="Padrones"
        descripcion="Un padrón por tipo de producto. Se renueva y cada renovación queda guardada."
        icono={VscBook}
        regresarA="/admin/patrimonio"
        acciones={
          <Link to="/admin/patrimonio/nuevo?tipo=padron">
            <BotonNuevo>Nuevo padrón</BotonNuevo>
          </Link>
        }
      />
      <AvisoDiseno />
      <TarjetasFiltro<Filtro>
        opciones={opciones}
        valor={filtro}
        onChange={setFiltro}
        etiqueta="Filtrar por estado del padrón"
      />
      <TablaDatos<DocPatrimonio>
        filas={filas}
        columnas={columnas}
        clave={(d) => d.id}
        busqueda={(d) => `${d.subtipo ?? ''} ${d.codigo}`}
        placeholder="Buscar tipo de producto..."
        nombre="padrones"
        iconoVacio={VscBook}
        colorFila={(d): TonoFila => ESTADOS[estadoDe(d)].tono}
        onFila={abrir}
        acciones={(d) => (
          <>
            <BotonFila icono={VscEye} titulo="Ver padrón" tono="info" onClick={() => abrir(d)} />
            <BotonFila icono={VscRefresh} titulo="Renovar" tono="ok" onClick={() => abrir(d)} />
          </>
        )}
      />
    </div>
  );
};

export default PadronesPage;
