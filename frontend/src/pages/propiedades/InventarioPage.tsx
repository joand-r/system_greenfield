import React, { useEffect, useMemo, useState } from 'react';
import { VscCircleSlash, VscListFlat, VscPackage, VscPass, VscWarning } from 'react-icons/vsc';
import { PaginaProp, Selector } from '../../components/propiedades/comunes';
import { ModalKardexItem } from '../../components/propiedades/modales/ModalKardexItem';
import { EstadoPill, TablaDatos, type Columna, type TonoFila } from '../../components/ui/TablaDatos';
import { TarjetasFiltro } from '../../components/ui/TarjetasFiltro';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { resumenItems, textoEnvases } from '../../components/propiedades/dominio/calculos';
import { bs, cant } from '../../components/propiedades/dominio/format';

interface Fila {
  id: string;
  itemId: number;
  nombre: string;
  codigo: string;
  clase: string;
  categoria: string;
  deposito: string;
  depositoId: number;
  propiedad: string;
  stock: number;
  unidad: string;
  minimo: number;
  estado: 'sin' | 'bajo' | 'ok';
  envases: string | null;
  valor: number;
  ubicacion: string;
}

type Filtro = 'todas' | 'ok' | 'bajo' | 'sin';

const TONO: Record<Fila['estado'], TonoFila> = { sin: 'peligro', bajo: 'aviso', ok: 'ok' };
const TEXTO: Record<Fila['estado'], string> = { sin: 'Sin stock', bajo: 'Bajo mínimo', ok: 'Normal' };
const COLOR_BARRA: Record<Fila['estado'], string> = { sin: 'bg-red-500', bajo: 'bg-amber-500', ok: 'bg-emerald-500' };

const BarraStock: React.FC<{ stock: number; minimo: number; estado: Fila['estado'] }> = ({ stock, minimo, estado }) => {
  const pct = minimo > 0 ? Math.min(100, (stock / (minimo * 2)) * 100) : stock > 0 ? 100 : 0;
  return (
    <div
      className="relative mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10"
      title={minimo > 0 ? `Mínimo: ${cant(minimo)}` : 'Sin mínimo definido'}
    >
      <div
        className={`h-full rounded-full ${COLOR_BARRA[estado]}`}
        style={{ width: `${Math.max(pct, stock > 0 ? 4 : 0)}%` }}
      />
      {minimo > 0 && <span className="absolute inset-y-0 left-1/2 w-px bg-black/40 dark:bg-white/50" />}
    </div>
  );
};

export const InventarioPage: React.FC = () => {
  const p = usePropiedades();
  const [dep, setDep] = useState('');
  const [cat, setCat] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [kardexDe, setKardexDe] = useState<number | null>(null);
  useEffect(() => {
    document.title = 'Inventario | Propiedades';
  }, []);

  const resumen = useMemo(() => resumenItems(p), [p.e, p.stock, p.idsActivos]);
  const filas: Fila[] = useMemo(() => {
    const out: Fila[] = [];
    p.depositosAlcance.forEach((d) =>
      p.e.items.forEach((item) => {
        const s = p.stockDe(d.id, item.id);
        if (s === 0 && item.depositoHabitualId !== d.id) return;
        const r = resumen.find((x) => x.item.id === item.id);
        out.push({
          id: `${d.id}:${item.id}`,
          itemId: item.id,
          nombre: item.nombre,
          codigo: item.codigo,
          clase: item.clase,
          categoria: p.lista(item.categoriaId),
          deposito: d.nombre,
          depositoId: d.id,
          propiedad: p.propiedad(d.propiedadId),
          stock: s,
          unidad: p.lista(item.unidadId).toLowerCase(),
          minimo: item.stockMinimo,
          estado: r?.sin ? 'sin' : r?.bajo ? 'bajo' : 'ok',
          envases: textoEnvases(p, item, s),
          valor: s * p.costo(item.id),
          ubicacion: item.ubicacion,
        });
      }),
    );
    return out;
  }, [p.e, p.stock, p.depositosAlcance, resumen]);

  const base = filas.filter((f) => (!dep || String(f.depositoId) === dep) && (!cat || f.categoria === cat));
  const cuenta = (e: Fila['estado']) => base.filter((f) => f.estado === e).length;
  const visibles = base.filter((f) => filtro === 'todas' || f.estado === filtro);
  const valorTotal = base.reduce((s, f) => s + f.valor, 0);
  const categorias = Array.from(new Set(filas.map((f) => f.categoria))).sort();

  const columnas: Columna<Fila>[] = [
    {
      titulo: 'Ítem',
      render: (f) => (
        <div>
          <p className="font-bold text-primary dark:text-white">{f.nombre}</p>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            {f.codigo} · {f.categoria}
            {f.ubicacion ? ` · ${f.ubicacion}` : ''}
          </p>
        </div>
      ),
    },
    {
      titulo: 'Depósito',
      render: (f) => (
        <span>
          {f.deposito}
          <span className="block text-[11px] text-body-color dark:text-body-color-dark">{f.propiedad}</span>
        </span>
      ),
    },
    {
      titulo: 'Stock',
      derecha: true,
      render: (f) => (
        <div>
          <p className="font-bold">
            {cant(f.stock)} {f.unidad}
          </p>
          {f.envases && <p className="text-[11px] text-body-color dark:text-body-color-dark">{f.envases}</p>}
          <div className="flex justify-end">
            <BarraStock stock={f.stock} minimo={f.minimo} estado={f.estado} />
          </div>
        </div>
      ),
    },
    { titulo: 'Mínimo', derecha: true, render: (f) => `${cant(f.minimo)} ${f.unidad}` },
    { titulo: 'Estado', render: (f) => <EstadoPill tono={TONO[f.estado]}>{TEXTO[f.estado]}</EstadoPill> },
    ...(p.puede.costos ? [{ titulo: 'Valor', derecha: true, render: (f: Fila) => bs(f.valor) }] : []),
  ];

  return (
    <PaginaProp
      titulo="Inventario"
      descripcion="Existencias por depósito, con alerta cuando algo baja de su mínimo."
      icono={VscPackage}
      meta={`${filas.length} línea${filas.length === 1 ? '' : 's'}`}
    >
      <TarjetasFiltro<Filtro>
        etiqueta="Filtrar por estado del stock"
        valor={filtro}
        onChange={setFiltro}
        opciones={[
          { valor: 'ok', titulo: 'Stock normal', icono: VscPass, tono: 'ok', cuenta: cuenta('ok') },
          { valor: 'bajo', titulo: 'Bajo el mínimo', icono: VscWarning, tono: 'aviso', cuenta: cuenta('bajo') },
          { valor: 'sin', titulo: 'Sin stock', icono: VscCircleSlash, tono: 'peligro', cuenta: cuenta('sin') },
          { valor: 'todas', titulo: 'Todas las líneas', icono: VscListFlat, tono: 'primario', cuenta: base.length },
        ]}
      />
      {p.puede.costos && (
        <div className="tarjeta flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
            <VscPackage className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
              Valor del inventario
            </p>
            <p className="font-titulo text-xl font-bold leading-tight text-black dark:text-white">{bs(valorTotal)}</p>
          </div>
          <p className="text-[11px] text-body-color dark:text-body-color-dark">
            Costo promedio de las entradas{dep || cat ? ' · según los filtros elegidos' : ''}
          </p>
        </div>
      )}
      <TablaDatos
        filas={visibles}
        columnas={columnas}
        clave={(f) => f.id}
        colorFila={(f) => TONO[f.estado]}
        onFila={(f) => setKardexDe(f.itemId)}
        busqueda={(f) => `${f.nombre} ${f.codigo} ${f.categoria} ${f.deposito}`}
        placeholder="Buscar ítem, código o depósito..."
        nombre="líneas"
        vacio="No hay existencias con esos filtros."
        barra={
          <>
            <Selector
              value={dep}
              onChange={setDep}
              placeholder="Todos los depósitos"
              opciones={p.depositosAlcance.map((d) => ({ id: d.id, label: d.nombre }))}
              className="campo-sm w-auto"
            />
            <Selector
              value={cat}
              onChange={setCat}
              placeholder="Todas las categorías"
              opciones={categorias.map((c) => ({ id: c, label: c }))}
              className="campo-sm w-auto"
            />
          </>
        }
      />
      {kardexDe != null && <ModalKardexItem itemId={kardexDe} onClose={() => setKardexDe(null)} />}
    </PaginaProp>
  );
};

export default InventarioPage;
