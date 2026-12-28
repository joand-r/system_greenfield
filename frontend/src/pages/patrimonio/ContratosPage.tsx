import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { VscCheck, VscClose, VscEye, VscFile, VscNote, VscRefresh, VscWarning } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { BotonNuevo } from '../../components/ui/Boton';
import { TablaDatos, BotonFila, EstadoPill, type Columna, type TonoFila } from '../../components/ui/TablaDatos';
import { TarjetasFiltro, type OpcionResumen } from '../../components/ui/TarjetasFiltro';
import { AvisoDiseno, FotoInmueble } from '../../components/patrimonio/Comunes';
import { CeldaCaducidad } from '../../components/patrimonio/CeldaCaducidad';
import {
  DOCUMENTOS,
  ESTADOS,
  TIPOS,
  estadoDe,
  fechaCorta,
  tipoLugarDe,
  type DocPatrimonio,
  type EstadoDoc,
} from '../../components/patrimonio/datos';

type Filtro = '' | 'VIGENTE' | 'POR_VENCER' | 'VENCIDO';

export const ContratosPage: React.FC = () => {
  const navegar = useNavigate();
  const [filtro, setFiltro] = useState<Filtro>('');
  useEffect(() => {
    document.title = 'Contratos de alquiler | Patrimonio';
  }, []);

  const todas = useMemo(() => DOCUMENTOS.filter((d) => d.tipo === 'contrato' && estadoDe(d) !== 'ARCHIVADO'), []);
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
      titulo: 'Lugar alquilado',
      render: (d) => (
        <div className="flex items-center gap-3">
          <FotoInmueble inmueble={{ id: d.id, nombre: d.nombre, foto: !!d.datos.foto }} />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-black dark:text-white">
              {tipoLugarDe(d.datos)}
              {d.datos.ubicacion ? ` · ${d.datos.ubicacion}` : ''}
            </p>
            <p className="truncate text-[11px] text-body-color dark:text-body-color-dark">
              {d.codigo}
              {d.datos.nro ? ` · Nro ${d.datos.nro}` : ''}
            </p>
          </div>
        </div>
      ),
    },
    {
      titulo: 'Fecha de pago',
      ocultarMovil: true,
      render: (d) => <span className="text-xs">{d.datos.fecha_pago ? fechaCorta(d.datos.fecha_pago) : '—'}</span>,
    },
    {
      titulo: 'Monto',
      derecha: true,
      render: (d) => <span className="text-xs font-bold text-black dark:text-white">{d.datos.monto ?? '—'}</span>,
    },
    { titulo: 'Factura', ocultarMovil: true, render: (d) => <span className="text-xs">{d.datos.factura ?? '—'}</span> },
    { titulo: 'Caduca', render: (d) => <CeldaCaducidad vence={d.vence} aviso={TIPOS.contrato.aviso} /> },
    {
      titulo: 'Estado',
      render: (d) => <EstadoPill tono={ESTADOS[estadoDe(d)].tono}>{ESTADOS[estadoDe(d)].texto}</EstadoPill>,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo="Contratos de alquiler"
        descripcion="Un contrato por lugar alquilado. Se renueva y cada renovación queda guardada."
        icono={VscNote}
        regresarA="/admin/patrimonio"
        acciones={
          <Link to="/admin/patrimonio/nuevo?tipo=contrato">
            <BotonNuevo>Nuevo contrato</BotonNuevo>
          </Link>
        }
      />
      <AvisoDiseno />
      <TarjetasFiltro<Filtro>
        opciones={opciones}
        valor={filtro}
        onChange={setFiltro}
        etiqueta="Filtrar por estado del contrato"
      />
      <TablaDatos<DocPatrimonio>
        filas={filas}
        columnas={columnas}
        clave={(d) => d.id}
        busqueda={(d) => `${tipoLugarDe(d.datos)} ${d.datos.ubicacion ?? ''} ${d.codigo} ${d.datos.nro ?? ''}`}
        placeholder="Buscar lugar o Nro..."
        nombre="contratos"
        iconoVacio={VscNote}
        colorFila={(d): TonoFila => ESTADOS[estadoDe(d)].tono}
        onFila={abrir}
        acciones={(d) => (
          <>
            <BotonFila icono={VscEye} titulo="Ver contrato" tono="info" onClick={() => abrir(d)} />
            <BotonFila icono={VscRefresh} titulo="Renovar" tono="ok" onClick={() => abrir(d)} />
          </>
        )}
      />
    </div>
  );
};

export default ContratosPage;
