import React, { useEffect, useState } from 'react';
import { VscKey, VscUnlock, VscCopy, VscCheck, VscWarning, VscLock, VscInfo } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { PaginationControl } from '../../components/ui/PaginationControl';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import { ModalBase } from '../../components/ui/ModalBase';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { useModalState, useDataTable } from '../../hooks';
import {
  usuariosComercialesService,
  UsuarioComercial,
  ClaveNueva,
} from '../../services/administracion/usuariosComerciales.service';

const hora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) : '';

/**
 * Usuarios con rol Comercial: ver, restablecer su PIN / contraseña y desbloquearlos.
 * Las claves NO se pueden ver (solo se guarda su versión cifrada): se genera una nueva y se muestra una sola vez.
 */
export const UsuariosComercialesPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const toast = useToast();

  const [usuarios, setUsuarios] = useState<UsuarioComercial[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const modalConfirmar = useModalState<UsuarioComercial>();
  const [claveNueva, setClaveNueva] = useState<ClaveNueva | null>(null);
  const [copiada, setCopiada] = useState(false);

  const {
    searchTerm: busqueda,
    setSearchTerm: setBusqueda,
    paginatedData,
    totalFiltered,
    pagination,
  } = useDataTable<UsuarioComercial>({
    data: usuarios,
    searchFields: ['nombre', 'usuario', 'email', 'personal_nombre', 'vehiculo_placa'],
    pageSize: 10,
  });

  const cargar = async () => {
    setCargando(true);
    try {
      setUsuarios((await usuariosComercialesService.listar()) || []);
      setError('');
    } catch (err: any) {
      setError(err.message || 'No se pudieron cargar los usuarios');
      setUsuarios([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    document.title = 'Usuarios comerciales';
    cargar();
  }, []);

  const restablecer = async () => {
    const u = modalConfirmar.data;
    if (!u) return;
    showLoading();
    try {
      const r = await usuariosComercialesService.restablecerClave(u.id);
      modalConfirmar.close();
      setCopiada(false);
      setClaveNueva(r);
      cargar();
    } catch (err: any) {
      toast.error('No se pudo restablecer', err.message || 'Intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  const desbloquear = async (u: UsuarioComercial) => {
    showLoading();
    try {
      await usuariosComercialesService.desbloquear(u.id);
      toast.success('Acceso desbloqueado', `${u.nombre} ya puede volver a entrar`);
      cargar();
    } catch (err: any) {
      toast.error('No se pudo desbloquear', err.message || 'Intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  const copiar = async () => {
    if (!claveNueva) return;
    try {
      await navigator.clipboard.writeText(claveNueva.clave);
      setCopiada(true);
    } catch {
      toast.info('No se pudo copiar', 'Anota la clave a mano');
    }
  };

  const cerrarClave = () => {
    setClaveNueva(null);
    setCopiada(false);
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={VscKey}
        titulo="Usuarios comerciales"
        descripcion="Consulta quién tiene acceso y restablece su PIN cuando lo olvide"
        regresarA="/admin/panel"
        meta={<>Total usuarios: {totalFiltered}</>}
      />

      {/* Aviso: por qué no se ven las claves */}
      <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs text-body-color dark:border-white/10 dark:bg-white/5 dark:text-body-color-dark">
        <VscInfo className="mt-0.5 h-4 w-4 shrink-0 text-primary dark:text-white" />
        <p>
          Las claves <b>no se pueden ver</b>: el sistema solo guarda su versión cifrada. Si alguien la olvida, usa{' '}
          <b>Restablecer PIN</b>: se genera una clave <b>temporal</b> que se muestra <b>una sola vez</b>. La persona la usa para entrar y ahí elige la suya.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">{error}</div>
      )}

      <CampoBusqueda tamano="grande" value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre, usuario, correo o placa..." />

      <div className="overflow-hidden tarjeta">
        {cargando ? (
          <SkeletonTabla sinMarco filas={6} columnas={5} />
        ) : paginatedData.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-body-color">
            <VscLock className="h-10 w-10 stroke-1" />
            <p className="text-sm font-semibold">No se encontraron usuarios comerciales</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  <th className="px-6 py-4">Usuario</th>
                  <th className="px-6 py-4">Persona</th>
                  <th className="px-6 py-4">Vehículo</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {paginatedData.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30">
                    <td className="px-6 py-4">
                      <p className="font-bold text-primary dark:text-white">{u.nombre}</p>
                      <p className="text-body-color dark:text-body-color-dark">{u.usuario || u.email}</p>
                    </td>
                    <td className="px-6 py-4 text-body-color dark:text-body-color-dark">
                      {u.personal_nombre ? (
                        <>
                          <p>{u.personal_nombre}</p>
                          <p className="opacity-70">{[u.cargo, u.departamento].filter(Boolean).join(' · ')}</p>
                        </>
                      ) : (
                        'Sin persona vinculada'
                      )}
                    </td>
                    <td className="px-6 py-4 font-semibold text-body-color dark:text-body-color-dark">{u.vehiculo_placa || '—'}</td>
                    <td className="px-6 py-4">
                      {u.bloqueado ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-1 font-bold text-red-600 dark:text-red-400">
                          <VscLock className="h-3.5 w-3.5" /> Bloqueado hasta {hora(u.bloqueado_hasta)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 font-bold text-primary dark:bg-white/10 dark:text-white">
                          <VscCheck className="h-3.5 w-3.5" /> Activo
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {u.bloqueado && (
                          <button onClick={() => desbloquear(u)} className="btn btn-md btn-secondary" title="Quitar el bloqueo por intentos fallidos">
                            <VscUnlock className="h-4 w-4" />
                            <span>Desbloquear</span>
                          </button>
                        )}
                        <button onClick={() => modalConfirmar.open(u)} className="btn btn-md btn-primary" title="Generar una clave temporal">
                          <VscKey className="h-4 w-4" />
                          <span>{u.email ? 'Restablecer clave' : 'Restablecer PIN'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!cargando && <PaginationControl pagination={pagination} totalItems={totalFiltered} />}

      {/* 1) Confirmación */}
      <ModalBase
        isOpen={modalConfirmar.isOpen}
        titulo={modalConfirmar.data?.email ? 'Restablecer contraseña' : 'Restablecer PIN'}
        subtitulo={modalConfirmar.data?.nombre}
        icono={VscKey}
        onClose={modalConfirmar.close}
        pie={
          <>
            <button type="button" onClick={modalConfirmar.close} className="btn btn-md btn-secondary">
              Cancelar
            </button>
            <button type="button" onClick={restablecer} className="btn btn-md btn-primary">
              <VscKey className="h-4 w-4" />
              <span>Generar clave temporal</span>
            </button>
          </>
        }
      >
        <p className="text-body-color dark:text-body-color-dark">
          Se generará una clave <b>temporal</b> para <b>{modalConfirmar.data?.nombre}</b>. La clave anterior dejará de funcionar y se quitará cualquier bloqueo. Al entrar, el sistema le pedirá elegir su propio {modalConfirmar.data?.email ? 'contraseña' : 'PIN'}.
        </p>
        <p className="text-body-color dark:text-body-color-dark">Quedará registrado en la bitácora quién lo hizo y cuándo.</p>
      </ModalBase>

      {/* 2) Clave nueva: se muestra una sola vez */}
      <ModalBase
        isOpen={!!claveNueva}
        titulo={claveNueva?.tipo === 'PIN' ? 'PIN temporal' : 'Contraseña temporal'}
        subtitulo={claveNueva?.nombre}
        icono={VscKey}
        onClose={cerrarClave}
        pie={
          <button type="button" onClick={cerrarClave} className="btn btn-md btn-primary">
            Listo, ya la anoté
          </button>
        }
      >
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 text-center dark:border-white/10 dark:bg-white/5">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
            Usuario: {claveNueva?.usuario || claveNueva?.email}
          </p>
          <p className="select-all font-mono text-4xl font-bold tracking-[0.3em] text-primary dark:text-white">{claveNueva?.clave}</p>
          <button type="button" onClick={copiar} className="btn btn-md btn-secondary mt-4">
            {copiada ? <VscCheck className="h-4 w-4" /> : <VscCopy className="h-4 w-4" />}
            <span>{copiada ? 'Copiada' : 'Copiar'}</span>
          </button>
        </div>
        <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-amber-700 dark:text-amber-400">
          <VscWarning className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Se muestra <b>una sola vez</b>. Al cerrar esta ventana ya no se podrá ver. Entrégasela a la persona por un medio seguro: al entrar tendrá que elegir la suya.</p>
        </div>
      </ModalBase>
    </div>
  );
};
