import React, { useEffect, useMemo, useState } from 'react';
import { VscPackage, VscWarning } from 'react-icons/vsc';
import { PaginaProp, Kpi, Selector } from '../../components/propiedades/comunes';
import { Insignia } from '../../components/ui/Insignia';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { resumenItems, textoEnvases } from '../../components/propiedades/calculos';
import { bs, cant } from '../../components/propiedades/format';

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

/** Inventario: cuánto hay de cada ítem en cada depósito */
export const InventarioPage: React.FC = () => {
  const p = usePropiedades();
  const [dep, setDep] = useState('');
  const [cat, setCat] = useState('');
  const [soloBajos, setSoloBajos] = useState(false);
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

  const visibles = filas.filter((f) => (!dep || String(f.depositoId) === dep) && (!cat || f.categoria === cat) && (!soloBajos || f.estado !== 'ok'));
  const valorTotal = filas.reduce((s, f) => s + f.valor, 0);
  const bajos = resumen.filter((r) => r.bajo || r.sin).length;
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
    { titulo: 'Depósito', render: (f) => <span>{f.deposito}<span className="block text-[11px] text-body-color dark:text-body-color-dark">{f.propiedad}</span></span> },
    {
      titulo: 'Stock',
      derecha: true,
      render: (f) => (
        <div>
          <p className="font-bold">{cant(f.stock)} {f.unidad}</p>
          {f.envases && <p className="text-[11px] text-body-color dark:text-body-color-dark">{f.envases}</p>}
        </div>
      ),
    },
    { titulo: 'Mínimo', derecha: true, render: (f) => `${cant(f.minimo)} ${f.unidad}` },
    { titulo: 'Estado', render: (f) => <Insignia tono={f.estado === 'sin' ? 'error' : f.estado === 'bajo' ? 'aviso' : 'ok'}>{f.estado === 'sin' ? 'Sin stock' : f.estado === 'bajo' ? 'Bajo mínimo' : 'Normal'}</Insignia> },
    ...(p.puede.costos ? [{ titulo: 'Valor', derecha: true, render: (f: Fila) => bs(f.valor) }] : []),
  ];

  return (
    <PaginaProp titulo="Inventario" descripcion="Existencias por depósito, con alerta cuando algo baja de su mínimo." icono={VscPackage} meta={`${filas.length} línea${filas.length === 1 ? '' : 's'}`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi icono={VscPackage} etiqueta="Ítems en stock" valor={resumen.filter((r) => !r.sin).length} />
        <Kpi icono={VscWarning} etiqueta="Por reponer" valor={bajos} tono={bajos ? 'aviso' : 'normal'} />
        {p.puede.costos && <Kpi icono={VscPackage} etiqueta="Valor del inventario" valor={bs(valorTotal)} pie="Costo promedio de las entradas" />}
      </div>
      <TablaDatos
        filas={visibles}
        columnas={columnas}
        clave={(f) => f.id}
        busqueda={(f) => `${f.nombre} ${f.codigo} ${f.categoria} ${f.deposito}`}
        placeholder="Buscar ítem, código o depósito..."
        nombre="líneas"
        vacio="No hay existencias con esos filtros."
        barra={
          <>
            <Selector value={dep} onChange={setDep} placeholder="Todos los depósitos" opciones={p.depositosAlcance.map((d) => ({ id: d.id, label: d.nombre }))} className="campo-sm w-auto" />
            <Selector value={cat} onChange={setCat} placeholder="Todas las categorías" opciones={categorias.map((c) => ({ id: c, label: c }))} className="campo-sm w-auto" />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-black dark:text-white">
              <input type="checkbox" checked={soloBajos} onChange={(e) => setSoloBajos(e.target.checked)} className="h-4 w-4 accent-[#06402B]" />
              Solo por reponer
            </label>
          </>
        }
      />
    </PaginaProp>
  );
};

export default InventarioPage;
