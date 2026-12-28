import React, { useEffect, useMemo, useState } from 'react';
import { LiaGasPumpSolid } from 'react-icons/lia';
import { PaginaProp, Vacio } from '../../components/propiedades/comunes';
import { ModalCarga } from '../../components/propiedades/modales/ModalCarga';
import { TablaDatos, type Columna } from '../../components/ui/TablaDatos';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { esCombustible, esTanque, rendimientoCarga } from '../../services/propiedades/store';
import {
  TarjetaTanque,
  tendenciaDeTanque,
  type ResumenTanque,
} from '../../components/propiedades/equipos/TarjetaTanque';
import { cant, fechaCorta } from '../../components/propiedades/dominio/format';
import type { CargaCombustible } from '../../components/propiedades/types';
import { etiquetaLote } from '../../components/propiedades/types';
import { BotonNuevo } from '../../components/ui/Boton';

export const CombustiblePage: React.FC = () => {
  const p = usePropiedades();
  const [cargando, setCargando] = useState(false);
  useEffect(() => {
    document.title = 'Combustible | Propiedades';
  }, []);

  const tanques = p.depositosAlcance.filter((d) => esTanque(p.e, d));
  const cargas = useMemo(
    () =>
      p.e.cargas
        .filter((c) => p.enAlcance(p.e.depositos.find((d) => d.id === c.depositoId)?.propiedadId))
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    [p.e.cargas, p.e.depositos, p.idsActivos],
  );
  const nivelTanque = (id: number) =>
    p.e.items.filter((i) => esCombustible(p.e, i)).reduce((s, i) => s + p.stockDe(id, i.id), 0);

  const columnas: Columna<CargaCombustible>[] = [
    { titulo: 'Fecha', render: (c) => fechaCorta(c.fecha) },
    {
      titulo: 'Equipo',
      render: (c) => (
        <span className="font-bold text-primary dark:text-white">
          {p.e.equipos.find((q) => q.id === c.equipoId)?.nombre ?? '—'}
        </span>
      ),
    },
    { titulo: 'Tanque', render: (c) => p.e.depositos.find((d) => d.id === c.depositoId)?.nombre ?? '—' },
    { titulo: 'Litros', derecha: true, render: (c) => <b>{cant(c.litros)} L</b> },
    {
      titulo: 'Lectura',
      derecha: true,
      render: (c) => {
        const q = p.e.equipos.find((x) => x.id === c.equipoId);
        return `${cant(c.lectura)} ${q?.tipoMedidor === 'km' ? 'km' : 'h'}`;
      },
    },
    {
      titulo: 'Rendimiento',
      derecha: true,
      render: (c) => {
        const r = rendimientoCarga(p.e, c);
        return r ? `${cant(r.valor)} ${r.unidad}` : '—';
      },
    },
    { titulo: 'Operador', render: (c) => p.operador(c.operadorId) },
    {
      titulo: 'Lote / labor',
      render: (c) =>
        [etiquetaLote(p.e.lotes.find((l) => l.id === c.loteId)), c.labor].filter(Boolean).join(' · ') || '—',
    },
  ];

  return (
    <PaginaProp
      titulo="Combustible"
      descripcion="Tanques y cargas a la maquinaria y vehículos. El diésel entra por Entradas."
      icono={LiaGasPumpSolid}
      acciones={p.puede.combustibleRegistrar && <BotonNuevo onClick={() => setCargando(true)}>Nueva carga</BotonNuevo>}
    >
      <div className="flex flex-col gap-4 min-[1900px]:flex-row-reverse min-[1900px]:items-start">
        <div className="grid w-full shrink-0 gap-2 sm:grid-cols-2 xl:grid-cols-3 min-[1900px]:sticky min-[1900px]:top-4 min-[1900px]:flex min-[1900px]:w-60 min-[1900px]:flex-col">
          {tanques.length === 0 ? (
            <div className="tarjeta">
              <Vacio
                icono={LiaGasPumpSolid}
                titulo="No hay tanques"
                texto='Crea un depósito de tipo "Tanque de combustible" en Depósitos.'
              />
            </div>
          ) : (
            tanques.map((d) => {
              const litros = nivelTanque(d.id);
              const principal = p.e.items
                .filter((i) => esCombustible(p.e, i))
                .map((i) => ({ i, s: p.stockDe(d.id, i.id) }))
                .sort((a, b) => b.s - a.s)[0];
              const resumen: ResumenTanque = {
                litros,
                combustible: principal && principal.s > 0 ? principal.i.nombre : '',
                nivel: d.capacidadL ? Math.max(0, Math.min(1, litros / d.capacidadL)) : null,
                tendencia: tendenciaDeTanque(p.e, d),
              };
              return <TarjetaTanque key={d.id} deposito={d} propiedad={p.propiedad(d.propiedadId)} resumen={resumen} />;
            })
          )}
        </div>
        <div className="min-w-0 flex-1">
          <TablaDatos
            filas={cargas}
            columnas={columnas}
            clave={(c) => c.id}
            busqueda={(c) =>
              `${p.e.equipos.find((q) => q.id === c.equipoId)?.nombre ?? ''} ${p.operador(c.operadorId)}`
            }
            placeholder="Buscar por equipo u operador..."
            nombre="cargas"
            vacio="Todavía no hay cargas de combustible."
          />
        </div>
      </div>

      {cargando && <ModalCarga onClose={() => setCargando(false)} />}
    </PaginaProp>
  );
};

export default CombustiblePage;
