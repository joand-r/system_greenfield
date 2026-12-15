import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscArrowRight, VscCreditCard, VscAdd, VscBell, VscNotebook, VscSync, VscNewFolder } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { TarjetaCaja } from '../../components/cajaChica/TarjetaCaja';
import { cajaChicaService } from '../../services/cajaChica.service';
import { useAuth } from '../../contexts/AuthContext';
import type { Caja } from '../../components/cajaChica/types';

interface Accion {
  ruta: string;
  titulo: string;
  descripcion: string;
  icono: IconType;
}

/** "Caja chica": mini dashboard con tus cajas y las acciones Registrar y Ver Caja Chica */
export const CajaChicaHubPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const [cajas, setCajas] = useState<Caja[] | null>(null);
  const [error, setError] = useState('');

  // Quien solo tiene el permiso de Reposición (Caja) entra aquí sin ver cajas propias.
  // "Registrar" (caja_chica) ve sus cajas; "Ver cajas chicas" (caja_ver) las ve todas, solo lectura.
  const registra = tienePermiso('caja_chica');
  const veTodas = tienePermiso('caja_ver');
  const veCajas = registra || veTodas;
  const puedeCrearCajas = tienePermiso('caja_config');

  useEffect(() => {
    document.title = 'Caja chica | Sistema de Activos';
    if (!veCajas) return setCajas([]);
    cajaChicaService
      .cajas()
      .then(setCajas)
      .catch((e: any) => {
        setError(e?.message || 'No se pudieron cargar tus cajas');
        setCajas([]);
      });
  }, [veCajas]);

  const puedeRegistrar = (cajas || []).some((c) => c.puede_registrar);
  const acciones: Accion[] = [
    ...(registra && (puedeRegistrar || cajas === null)
      ? [{ ruta: '/admin/caja-chica/registrar', titulo: 'Registrar', descripcion: 'Anota un gasto de tu caja: tipo, detalle, valor y su constancia.', icono: VscAdd }]
      : []),
    ...(veCajas
      ? [{ ruta: '/admin/caja-chica/ver', titulo: 'Ver Caja Chica', descripcion: veTodas ? 'Gastos, saldo y reporte en PDF de todas las cajas.' : 'Tus gastos, el saldo de la caja y el reporte en PDF.', icono: VscNotebook }]
      : []),
    ...(tienePermiso('caja_reposicion')
      ? [{ ruta: '/admin/caja-chica/reposicion', titulo: 'Reposición', descripcion: 'Repón las cajas a fin de mes (uso exclusivo de Caja).', icono: VscSync }]
      : []),
    ...(tienePermiso('caja_alertas')
      ? [{ ruta: '/admin/caja-chica/alertas', titulo: 'Alertas', descripcion: 'Cajas con demasiadas reposiciones en el mes (auxiliar contable).', icono: VscBell }]
      : []),
    ...(puedeCrearCajas
      ? [{ ruta: '/admin/caja-chica/cajas', titulo: 'Crear cajas chicas', descripcion: 'Crea cada caja con su lugar, responsable y fondo, y designa quién aprueba sus compras.', icono: VscNewFolder }]
      : []),
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 font-fruitela">
      <EncabezadoPagina
        titulo="Caja chica"
        descripcion="Registra los gastos de tus cajas y revisa su saldo."
        icono={VscCreditCard}
        regresarA="/admin/panel"
      />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {acciones.map((a) => (
          <li key={a.ruta}>
            <Link to={a.ruta} className="tarjeta group flex h-full flex-col gap-4 p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
                <a.icono className="h-6 w-6" />
              </span>
              <span className="flex-1">
                <span className="block font-titulo text-lg font-bold text-black dark:text-white">{a.titulo}</span>
                <span className="mt-1 block text-xs text-body-color dark:text-body-color-dark">{a.descripcion}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-white">
                Entrar <VscArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {veCajas && (
      <section className="space-y-3">
        <h2 className="font-titulo text-lg font-bold text-black dark:text-white">{veTodas ? 'Cajas chicas' : 'Tus cajas'}</h2>

        {error && <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">{error}</div>}

        {cajas === null ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="tarjeta h-44 animate-pulse bg-gray-light/60 dark:bg-white/5" />
            ))}
          </div>
        ) : cajas.length === 0 ? (
          <div className="tarjeta flex flex-col items-center gap-2 p-8 text-center text-body-color dark:text-body-color-dark">
            <VscCreditCard className="h-10 w-10 stroke-1" />
            <p className="text-sm font-bold text-black dark:text-white">{veTodas ? 'Todavía no hay cajas chicas' : 'Todavía no tienes cajas chicas'}</p>
            <p className="max-w-md text-xs">
              {veTodas
                ? puedeCrearCajas
                  ? 'Crea la primera con "Crear cajas chicas".'
                  : 'Cuando se creen cajas chicas aparecerán aquí.'
                : 'Pide al administrador que te designe responsable de una caja. Tu usuario debe estar enlazado a tu ficha de Personal.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cajas.map((c) => (
              <Link key={c.id} to={`/admin/caja-chica/ver?caja=${c.id}`} className="block rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
                <TarjetaCaja caja={c} />
              </Link>
            ))}
          </div>
        )}
      </section>
      )}
    </div>
  );
};

export default CajaChicaHubPage;
