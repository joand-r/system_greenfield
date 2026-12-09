import React from 'react';
import { Navigate, NavLink, useParams } from 'react-router-dom';
import { VscSettingsGear } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { EmbebidoContext } from '../../components/ui/EmbebidoContext';
import { useAuth } from '../../contexts/AuthContext';
import { GRUPOS_GESTION } from '../../config/gestion';
import { PersonalPage } from '../organizacion/PersonalPage';
import { DepartamentosPage } from '../organizacion/DepartamentosPage';
import { CatalogoPage } from './CatalogoPage';
import { UsuariosComercialesPage } from './UsuariosComercialesPage';
import { MarcasPage } from '../activos/MarcasPage';
import { ProveedoresPage } from '../activos/ProveedoresPage';
import { LugaresPage } from '../activos/LugaresPage';
import { CatalogoVehiculoPage } from '../vehiculos/CatalogoVehiculoPage';
import { PlanesPage } from '../telefonia/PlanesPage';
import { TelefoniasPage } from '../telefonia/TelefoniasPage';

/** Qué pantalla se muestra a la derecha para cada sección (el slug va en la dirección) */
const VISTAS: Record<string, () => React.ReactElement> = {
  personal: () => <PersonalPage />,
  departamentos: () => <DepartamentosPage />,
  clientes: () => <CatalogoPage clave="clientes" regresarA="/admin/gestion" />,
  'usuarios-comerciales': () => <UsuariosComercialesPage />,
  marcas: () => <MarcasPage />,
  proveedores: () => <ProveedoresPage />,
  lugares: () => <LugaresPage />,
  accesorios: () => <CatalogoVehiculoPage catalogo="accesorios" />,
  'tipos-mantenimiento': () => <CatalogoVehiculoPage catalogo="tipos-mantenimiento" />,
  talleres: () => <CatalogoVehiculoPage catalogo="talleres" />,
  planes: () => <PlanesPage />,
  telefonias: () => <TelefoniasPage />,
};

/**
 * Gestión: los CRUDs básicos de todos los módulos en una sola página.
 * A la izquierda, la lista agrupada por módulo; a la derecha, el CRUD elegido.
 */
export const GestionPage: React.FC = () => {
  const { seccion } = useParams<{ seccion?: string }>();
  const { tienePermiso } = useAuth();

  // Cada quien ve solo lo que su permiso deja
  const grupos = GRUPOS_GESTION
    .map((g) => ({ ...g, secciones: g.secciones.filter((s) => tienePermiso(s.permiso)) }))
    .filter((g) => g.secciones.length > 0);
  const todas = grupos.flatMap((g) => g.secciones);

  const actual = todas.find((s) => s.slug === seccion);
  if (!actual && todas.length > 0) return <Navigate to={`/admin/gestion/${todas[0].slug}`} replace />;

  const Vista = actual ? VISTAS[actual.slug] : undefined;

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscSettingsGear} titulo="Gestión" descripcion="Catálogos y datos base de cada módulo" regresarA={false} />

      <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav
          aria-label="Secciones de Gestión"
          className="rounded-2xl border border-black/5 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-dark lg:sticky lg:top-4"
        >
          {grupos.map((g) => (
            <div key={g.clave} className="mb-3 last:mb-0">
              <p className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
                <g.icono className="h-3.5 w-3.5" />
                {g.titulo}
              </p>
              <ul className="space-y-0.5">
                {g.secciones.map((s) => (
                  <li key={s.slug}>
                    <NavLink
                      to={`/admin/gestion/${s.slug}`}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                          isActive
                            ? 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'
                            : 'text-black hover:bg-gray-light dark:text-white dark:hover:bg-white/5'
                        }`
                      }
                    >
                      <s.icono className="h-4 w-4 shrink-0" />
                      <span className="truncate">{s.titulo}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <section className="min-w-0">
          {Vista && (
            <EmbebidoContext.Provider value={true}>
              {/* key: al cambiar de sección la pantalla empieza limpia */}
              <div key={actual!.slug}>
                <Vista />
              </div>
            </EmbebidoContext.Provider>
          )}
        </section>
      </div>
    </div>
  );
};
