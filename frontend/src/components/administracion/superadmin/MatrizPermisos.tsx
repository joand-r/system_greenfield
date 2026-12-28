import React, { useCallback, useEffect, useState } from 'react';
import { VscLock, VscClose, VscDiscard } from 'react-icons/vsc';
import {
  superadminService,
  ModuloPermiso,
  RolPermisos,
  UsuarioPermisos,
} from '../../../services/administracion/superadmin.service';
import { useToast } from '../../../contexts/ToastContext';
import { SkeletonTabla } from '../../ui/Skeleton';
import ConfirmModal from '../../ui/ConfirmModal';
import { Boton, BotonIcono, BotonNuevo } from '../../ui/Boton';
import { CampoBusqueda } from '../../ui/CampoBusqueda';
import { Interruptor as InterruptorUI, BotonTarjeta, BotonLink } from '../../ui/Controles';
import { BotonEliminar } from '../../ui/TablaDatos';
import { comoErrorApp } from '../../../utils/errores';

type Vista = 'roles' | 'usuarios';

const Interruptor: React.FC<{ activo: boolean; bloqueado?: boolean; onChange?: () => void; etiqueta: string }> = ({
  activo,
  bloqueado,
  onChange,
  etiqueta,
}) => (
  <InterruptorUI activo={activo} etiqueta={etiqueta} disabled={bloqueado} onClick={onChange}>
    {bloqueado && <VscLock className="h-3 w-3 text-primary" />}
  </InterruptorUI>
);

const DEPENDE_DE: Record<string, string> = {
  vehiculos_registrar: 'vehiculos',
  vehiculos_validar: 'vehiculos',
  vehiculos_anular: 'vehiculos',
  activos_registrar: 'activos',
  movimientos_registrar: 'movimientos',
  lineas_registrar: 'lineas',
  celulares_registrar: 'celulares',
  prop_inventario_registrar: 'prop_inventario',
  prop_control_stock: 'prop_inventario',
  prop_equipos_registrar: 'prop_equipos',
  prop_solicitudes: 'prop_equipos',
  prop_solicitudes_aprobar: 'prop_solicitudes',
  prop_combustible_registrar: 'prop_combustible',
  prop_lotes_registrar: 'prop_lotes',
  prop_encargados: 'prop_personal',
  rec_documentos_registrar: 'rec_documentos',
  rec_inventario_registrar: 'rec_inventario',
  rec_contactos_registrar: 'rec_contactos',
  rec_personal_editar: 'rec_personal',
  rec_personal_documentos: 'rec_personal_editar',
  rec_personal_familia: 'rec_personal',
};

const SENSIBLES = new Set(['prop_costos', 'prop_bitacora', 'rec_personal_documentos', 'rec_personal_familia']);

type ItemPermiso = ModuloPermiso & { hijo: boolean };

const agrupar = (modulos: ModuloPermiso[]) => {
  const grupos: { grupo: string; items: ItemPermiso[] }[] = [];
  modulos.forEach((m) => {
    if (DEPENDE_DE[m.clave]) return;
    let g = grupos.find((x) => x.grupo === m.grupo);
    if (!g) grupos.push((g = { grupo: m.grupo, items: [] }));
    g.items.push({ ...m, hijo: false });
    modulos.filter((h) => DEPENDE_DE[h.clave] === m.clave).forEach((h) => g!.items.push({ ...h, hijo: true }));
  });
  return grupos;
};

const cadena = (clave: string, nuevo: boolean, tiene: (c: string) => boolean): [string, boolean][] => {
  const padre = DEPENDE_DE[clave];
  if (nuevo && padre && !tiene(padre))
    return [
      [padre, true],
      [clave, true],
    ];
  if (!nuevo) {
    const hijos = Object.keys(DEPENDE_DE).filter((h) => DEPENDE_DE[h] === clave && tiene(h));
    return [[clave, false], ...hijos.map((h): [string, boolean] => [h, false])];
  }
  return [[clave, nuevo]];
};

const NombrePermiso: React.FC<{ m: ItemPermiso }> = ({ m }) => (
  <div className={`flex items-start gap-2 ${m.hijo ? 'pl-6' : ''}`}>
    {m.hijo && (
      <span aria-hidden className="mt-0.5 select-none text-base leading-none text-primary/40 dark:text-white/30">
        └
      </span>
    )}
    <div>
      <p className={`text-black dark:text-white ${m.hijo ? 'text-[13px] font-semibold' : 'font-semibold'}`}>
        {m.nombre}
        {SENSIBLES.has(m.clave) && (
          <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
            Sensible
          </span>
        )}
      </p>
      <p className="text-xs text-body-color dark:text-body-color-dark">{m.descripcion}</p>
    </div>
  </div>
);

export const MatrizPermisos: React.FC<{ vista: Vista }> = ({ vista }) => {
  const toast = useToast();
  const [cargando, setCargando] = useState(true);
  const [modulos, setModulos] = useState<ModuloPermiso[]>([]);
  const [roles, setRoles] = useState<RolPermisos[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState<
    { id: number | string; nombre: string; email: string; rol: string | null }[]
  >([]);
  const [buscando, setBuscando] = useState(false);
  const [usuario, setUsuario] = useState<UsuarioPermisos | null>(null);
  const [cargandoUsuario, setCargandoUsuario] = useState(false);

  const [creando, setCreando] = useState(false);
  const [nombreRol, setNombreRol] = useState('');
  const [descRol, setDescRol] = useState('');
  const [copiarDe, setCopiarDe] = useState('');
  const [rolAEliminar, setRolAEliminar] = useState<RolPermisos | null>(null);

  const cargar = useCallback(async () => {
    try {
      const mr = await superadminService.getMatrizRoles();
      setModulos(mr.modulos);
      setRoles(mr.roles);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('Error', e.message || 'No se pudo cargar la matriz de permisos');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    const t = busqueda.trim();
    if (t.length < 2) {
      setResultados([]);
      setBuscando(false);
      return;
    }
    setBuscando(true);
    const id = setTimeout(async () => {
      try {
        setResultados(await superadminService.buscarUsuariosPermisos(t));
      } catch {
        setResultados([]);
      } finally {
        setBuscando(false);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [busqueda]);

  const elegirUsuario = async (id: number | string) => {
    setResultados([]);
    setBusqueda('');
    setCargandoUsuario(true);
    try {
      const r = await superadminService.getMatrizUsuario(id);
      setUsuario(r.usuario);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('Error', e.message || 'No se pudo cargar el usuario');
    } finally {
      setCargandoUsuario(false);
    }
  };

  const cambiarRol = async (rol: RolPermisos, clave: string) => {
    const lista = cadena(clave, !rol.permisos[clave], (c) => !!rol.permisos[c]);
    setRoles((rs) =>
      rs.map((r) => (r.id === rol.id ? { ...r, permisos: { ...r.permisos, ...Object.fromEntries(lista) } } : r)),
    );
    avisarCadena(lista, clave);
    try {
      for (const [c, v] of lista) await superadminService.setPermisoRol(rol.id, c, v);
      if (usuario)
        superadminService
          .getMatrizUsuario(usuario.id)
          .then((r) => setUsuario(r.usuario))
          .catch(() => {});
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo guardar', e.message || 'Intenta de nuevo');
      cargar();
    }
  };

  const avisarCadena = (lista: [string, boolean][], clave: string) => {
    if (lista.length < 2) return;
    const nombre = (c: string) => modulos.find((m) => m.clave === c)?.nombre || c;
    const otros = lista.filter(([c]) => c !== clave).map(([c]) => nombre(c));
    if (lista[0][1])
      toast.info('Se activó también', `"${otros[0]}": hace falta para poder ${nombre(clave).toLowerCase()}.`);
    else toast.info('Se quitaron también', otros.join(', '));
  };

  const cambiarUsuario = async (u: UsuarioPermisos, clave: string, valor: boolean | null) => {
    try {
      const lista =
        valor === null
          ? [[clave, null] as [string, boolean | null]]
          : cadena(clave, valor, (c) => !!u.permisos[c]?.acceso);
      if (valor !== null) avisarCadena(lista as [string, boolean][], clave);
      for (const [c, v] of lista) await superadminService.setPermisoUsuario(u.id, c, v);
      setUsuario((await superadminService.getMatrizUsuario(u.id)).usuario);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo guardar', e.message || 'Intenta de nuevo');
    }
  };

  const crearRol = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await superadminService.crearRol({
        nombre: nombreRol,
        descripcion: descRol || undefined,
        copiar_de: copiarDe || undefined,
      });
      toast.success('Rol creado', `Se creó el rol "${nombreRol}". Ahora marca los módulos que tendrá.`);
      setCreando(false);
      setNombreRol('');
      setDescRol('');
      setCopiarDe('');
      await cargar();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('No se pudo crear', err.message || 'Revisa el nombre del rol');
    }
  };

  const eliminarRol = async () => {
    if (!rolAEliminar) return;
    try {
      await superadminService.eliminarRol(rolAEliminar.id);
      toast.success('Rol eliminado', rolAEliminar.nombre);
      await cargar();
    } catch (causa) {
      const err = comoErrorApp(causa);
      toast.error('No se pudo eliminar', err.message || 'Cambia de rol a sus usuarios primero');
    } finally {
      setRolAEliminar(null);
    }
  };

  const grupos = agrupar(modulos);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-black dark:text-white">
            {vista === 'roles' ? 'Permisos por rol' : 'Permisos por usuario'}
          </h2>
          <p className="text-xs text-body-color dark:text-body-color-dark">
            {vista === 'roles'
              ? 'Marca qué módulos y acciones tiene cada rol. Todos sus usuarios lo heredan.'
              : 'Busca a una persona y dale o quítale algo distinto de lo que dice su rol.'}
          </p>
        </div>
      </div>

      {cargando ? (
        <SkeletonTabla filas={8} columnas={4} />
      ) : vista === 'roles' ? (
        <>
          <div className="flex justify-end">
            <BotonNuevo onClick={() => setCreando(true)}>Nuevo rol</BotonNuevo>
          </div>

          <div className="tarjeta overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-stroke dark:border-stroke-dark">
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">
                    Módulo
                  </th>
                  {roles.map((r) => (
                    <th key={r.id} className="px-4 py-4 text-center align-top">
                      <p className="flex items-center justify-center gap-1 text-sm font-bold text-black dark:text-white">
                        {r.nombre}
                        {!r.es_sistema && <BotonEliminar titulo="Eliminar rol" onClick={() => setRolAEliminar(r)} />}
                      </p>
                      <p className="text-[11px] font-normal text-body-color dark:text-body-color-dark">
                        {r.usuarios} usuario{r.usuarios === 1 ? '' : 's'}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grupos.map((g) => (
                  <React.Fragment key={g.grupo}>
                    <tr className="bg-gray-light/60 dark:bg-white/5">
                      <td
                        colSpan={roles.length + 1}
                        className="px-5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-primary dark:text-white/70"
                      >
                        {g.grupo}
                      </td>
                    </tr>
                    {g.items.map((m) => (
                      <tr
                        key={m.clave}
                        className={`border-b border-stroke last:border-0 dark:border-stroke-dark ${m.hijo ? 'bg-gray-light/30 dark:bg-white/[0.02]' : ''}`}
                      >
                        <td className="px-5 py-3">
                          <NombrePermiso m={m} />
                        </td>
                        {roles.map((r) => (
                          <td key={r.id} className="px-4 py-3 text-center">
                            <Interruptor
                              activo={!!r.permisos[m.clave]}
                              bloqueado={r.nombre === 'Administrador'}
                              onChange={() => cambiarRol(r, m.clave)}
                              etiqueta={`${r.nombre} · ${m.nombre}`}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <CampoBusqueda
              tamano="grande"
              value={busqueda}
              onChange={setBusqueda}
              placeholder="Buscar usuario, correo o rol..."
            />
            {busqueda.trim().length >= 2 && (
              <div className="tarjeta absolute z-20 mt-2 w-full overflow-hidden p-1">
                {buscando ? (
                  <p className="px-4 py-3 text-xs text-body-color dark:text-body-color-dark">Buscando…</p>
                ) : resultados.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-body-color dark:text-body-color-dark">Sin resultados</p>
                ) : (
                  resultados.map((r) => (
                    <BotonTarjeta
                      variante="fila"
                      className="flex flex-col px-4 py-2.5"
                      key={r.id}
                      onClick={() => elegirUsuario(r.id)}
                    >
                      <span className="text-sm font-semibold text-black dark:text-white">{r.nombre}</span>
                      <span className="text-xs text-body-color dark:text-body-color-dark">
                        {r.email} · {r.rol || 'Sin rol'}
                      </span>
                    </BotonTarjeta>
                  ))
                )}
              </div>
            )}
          </div>

          {cargandoUsuario ? (
            <SkeletonTabla filas={modulos.length || 8} columnas={2} />
          ) : !usuario ? (
            <p className="tarjeta p-8 text-center text-sm text-body-color dark:text-body-color-dark">
              Escribe el nombre o el correo de un usuario para ver y cambiar sus permisos.
            </p>
          ) : (
            <div className="tarjeta overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-stroke px-5 py-4 dark:border-stroke-dark">
                <div>
                  <p className="font-bold text-black dark:text-white">{usuario.nombre}</p>
                  <p className="text-xs text-body-color dark:text-body-color-dark">
                    {usuario.email} · <span className="font-semibold">{usuario.rol || 'Sin rol'}</span>
                  </p>
                </div>
                <BotonIcono onClick={() => setUsuario(null)} etiqueta="Cerrar">
                  <VscClose className="h-5 w-5" />
                </BotonIcono>
              </div>
              {grupos.map((g) => (
                <div key={g.grupo}>
                  <p className="bg-gray-light/60 px-5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-primary dark:bg-white/5 dark:text-white/70">
                    {g.grupo}
                  </p>
                  {g.items.map((m) => {
                    const p = usuario.permisos[m.clave];
                    const esAdmin = usuario.rol === 'Administrador';
                    return (
                      <div
                        key={m.clave}
                        className={`flex items-center justify-between gap-4 border-b border-stroke px-5 py-3 last:border-0 dark:border-stroke-dark ${m.hijo ? 'bg-gray-light/30 dark:bg-white/[0.02]' : ''}`}
                      >
                        <NombrePermiso m={m} />
                        <div className="flex items-center gap-3">
                          {p?.origen === 'usuario' ? (
                            <BotonLink
                              tono="aviso"
                              tamano="xs"
                              className="gap-0.5"
                              onClick={() => cambiarUsuario(usuario, m.clave, null)}
                              title="Quitar la excepción y volver a lo que dice su rol"
                            >
                              <VscDiscard className="h-3.5 w-3.5" /> personalizado
                            </BotonLink>
                          ) : (
                            <span className="text-[11px] text-body-color/60 dark:text-body-color-dark/60">
                              {esAdmin ? 'siempre' : 'del rol'}
                            </span>
                          )}
                          <Interruptor
                            activo={!!p?.acceso}
                            bloqueado={esAdmin}
                            onChange={() => cambiarUsuario(usuario, m.clave, !p?.acceso)}
                            etiqueta={`${usuario.nombre} · ${m.nombre}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {creando && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setCreando(false)}
        >
          <form
            onSubmit={crearRol}
            onClick={(e) => e.stopPropagation()}
            className="tarjeta w-full max-w-md space-y-4 p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-titulo text-lg font-bold text-black dark:text-white">Nuevo rol</h3>
              <BotonIcono type="button" onClick={() => setCreando(false)} etiqueta="Cerrar" tamano="sm">
                <VscClose className="h-5 w-5" />
              </BotonIcono>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-black dark:text-white">Nombre</label>
              <input
                aria-label="Nombre"
                className="campo"
                value={nombreRol}
                onChange={(e) => setNombreRol(e.target.value)}
                placeholder="Ej: Auditor"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-black dark:text-white">Descripción (opcional)</label>
              <input
                aria-label="Descripción (opcional)"
                className="campo"
                value={descRol}
                onChange={(e) => setDescRol(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-black dark:text-white">Copiar permisos de</label>
              <select
                aria-label="Copiar permisos de"
                className="campo"
                value={copiarDe}
                onChange={(e) => setCopiarDe(e.target.value)}
              >
                <option value="">Empezar sin ningún módulo</option>
                {roles.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Boton type="button" onClick={() => setCreando(false)} variante="secondary">
                Cancelar
              </Boton>
              <Boton type="submit">Guardar</Boton>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={!!rolAEliminar}
        onCancel={() => setRolAEliminar(null)}
        onConfirm={eliminarRol}
        title="¿Eliminar rol?"
        message={`Se eliminará el rol "${rolAEliminar?.nombre}". Solo se puede si no tiene usuarios asignados.`}
        confirmText="Eliminar"
        confirmVariant="danger"
      />
    </div>
  );
};
