import React, { useState, useEffect } from 'react';
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  superadminService,
  UsuarioAdmin,
  BitacoraEntry,
  BitacoraStats,
  BackupInfo,
  PersonalVinculable,
} from '../../services/administracion/superadmin.service';
import { MatrizPermisos } from '../../components/administracion/superadmin/MatrizPermisos';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { SkeletonFormulario, SkeletonTabla } from '../../components/ui/Skeleton';
import {
  VscShield,
  VscLock,
  VscAccount,
  VscHistory,
  VscDatabase,
  VscAdd,
  VscEdit,
  VscTrash,
  VscChevronDown,
  VscChevronUp,
  VscClose } from 'react-icons/vsc';

const ACCIONES = ['INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'PERMISO_ROL', 'PERMISO_USUARIO'];

export const SuperadminPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<'usuarios' | 'permisos' | 'bitacora' | 'backups'>('usuarios');

  // Estados de Usuarios
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [errorCarga, setErrorCarga] = useState('');
  const [personal, setPersonal] = useState<PersonalVinculable[]>([]);
  const [personalId, setPersonalId] = useState('');
  const [personalOriginal, setPersonalOriginal] = useState('');
  const [modalUsuario, setModalUsuario] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [usuarioEditId, setUsuarioEditId] = useState<number | null>(null);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [rolId, setRolId] = useState('');
  const [confirmEliminar, setConfirmEliminar] = useState(false);
  const [usuarioAEliminar, setUsuarioAEliminar] = useState<UsuarioAdmin | null>(null);

  // Estados de Bitácora
  const [registros, setRegistros] = useState<BitacoraEntry[]>([]);
  const [stats, setStats] = useState<BitacoraStats | null>(null);
  const [tablas, setTablas] = useState<string[]>([]);
  const [totalBitacora, setTotalBitacora] = useState(0);
  const [filtroTabla, setFiltroTabla] = useState('');
  const [filtroAccion, setFiltroAccion] = useState('');
  const [pagina, setPagina] = useState(0);
  const [expandido, setExpandido] = useState<number | null>(null);
  const POR_PAGINA = 50;

  // Estados de Backups
  const [backupInfo, setBackupInfo] = useState<BackupInfo | null>(null);
  const [cargandoUsuarios, setCargandoUsuarios] = useState(true);
  const [cargandoBitacora, setCargandoBitacora] = useState(true);
  const [cargandoBackups, setCargandoBackups] = useState(true);

  useEffect(() => {
    document.title = 'Panel Superadministrador';
    cargarUsuariosYRoles();
    cargarStatsBitacora();
  }, []);

  useEffect(() => {
    if (activeTab === 'bitacora') {
      cargarRegistrosBitacora();
    } else if (activeTab === 'backups' && !backupInfo) {
      cargarBackupsInfo();
    }
  }, [activeTab, filtroTabla, filtroAccion, pagina]);

  const cargarUsuariosYRoles = async () => {
    // Cada consulta va por separado: si una falla (p. ej. falta aplicar una migración), las demás siguen cargando
    const [u, r, v] = await Promise.allSettled([
      superadminService.getUsuarios(),
      superadminService.getRoles(),
      superadminService.getPersonal(),
    ]);
    if (v.status === 'fulfilled') setPersonal(v.value || []);
    if (u.status === 'fulfilled') setUsuarios(u.value || []);
    if (r.status === 'fulfilled') setRoles(r.value || []);
    const falla = [u, r, v].find((x) => x.status === 'rejected') as PromiseRejectedResult | undefined;
    if (falla) {
      console.error('Error cargando usuarios y roles:', falla.reason);
      setErrorCarga('No se pudieron cargar todos los datos. Si estás con una base local, aplica las migraciones pendientes (npm run db:migrate).');
    } else {
      setErrorCarga('');
    }
    setCargandoUsuarios(false);
  };

  const cargarStatsBitacora = async () => {
    try {
      const [s, t] = await Promise.all([
        superadminService.getBitacoraStats(),
        superadminService.getBitacoraTables(),
      ]);
      setStats(s || null);
      setTablas(t || []);
    } catch (e: any) {
      console.error('Error cargando bitácora stats:', e);
    }
  };

  const cargarRegistrosBitacora = async () => {
    setCargandoBitacora(true);
    try {
      const data = await superadminService.getBitacora({
        tabla: filtroTabla || undefined,
        accion: filtroAccion || undefined,
        limit: POR_PAGINA,
        offset: pagina * POR_PAGINA,
      });
      setRegistros(data.registros || []);
      setTotalBitacora(data.total || 0);
    } catch (e: any) {
      toast.error('Error', e.message || 'No se pudieron cargar los registros de auditoría');
    } finally {
      setCargandoBitacora(false);
    }
  };

  const cargarBackupsInfo = async () => {
    setCargandoBackups(true);
    try {
      const b = await superadminService.getBackupsInfo();
      setBackupInfo(b);
    } catch (e: any) {
      toast.error('Error', e.message || 'No se pudo cargar la información de backups');
    } finally {
      setCargandoBackups(false);
    }
  };

  // Manejo de Usuarios
  const limpiarFormulario = () => {
    setNombre('');
    setEmail('');
    setUsuario('');
    setPassword('');
    setRolId('');
    setPersonalId('');
    setPersonalOriginal('');
    setUsuarioEditId(null);
    setModoEdicion(false);
  };

  const abrirModalCrear = () => {
    limpiarFormulario();
    if (roles.length > 0) setRolId(String(roles[0].id));
    setModalUsuario(true);
  };

  const abrirModalEditar = (u: UsuarioAdmin) => {
    limpiarFormulario();
    setModoEdicion(true);
    setUsuarioEditId(u.id);
    setNombre(u.nombre);
    setEmail(u.email || '');
    setUsuario(u.usuario || '');
    const rolObj = roles.find((r) => r.nombre === u.rol);
    if (rolObj) setRolId(String(rolObj.id));
    setPersonalId(u.personal_id ? String(u.personal_id) : '');
    setPersonalOriginal(u.personal_id ? String(u.personal_id) : '');
    setModalUsuario(true);
  };

  const esRolComercial = roles.find((r) => String(r.id) === rolId)?.nombre === 'Comercial';

  const handleGuardarUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre || !rolId || (esRolComercial ? !usuario.trim() : !email.trim())) {
      toast.error('Campos requeridos', 'Por favor llena todos los campos obligatorios');
      return;
    }
    if (!modoEdicion && !password) {
      toast.error('Campos requeridos', esRolComercial ? 'El PIN es obligatorio para nuevos usuarios' : 'La contraseña es obligatoria para nuevos usuarios');
      return;
    }
    if (esRolComercial && !email.trim() && password && !/^\d{4,6}$/.test(password)) {
      toast.error('PIN inválido', 'El PIN debe tener de 4 a 6 dígitos');
      return;
    }

    showLoading();
    try {
      if (modoEdicion && usuarioEditId) {
        await superadminService.actualizarUsuario(usuarioEditId, {
          nombre,
          email: email.trim() || null,
          usuario: usuario.trim() || null,
          ...(password ? { password } : {}),
          rol_id: parseInt(rolId),
          ...(personalId !== personalOriginal ? { personal_id: personalId ? parseInt(personalId) : null } : {}),
        });
        toast.success('Usuario actualizado', 'Los datos del usuario han sido actualizados');
      } else {
        await superadminService.crearUsuario({
          nombre,
          email: email.trim() || null,
          usuario: usuario.trim() || null,
          password,
          rol_id: parseInt(rolId),
          ...(personalId ? { personal_id: parseInt(personalId) } : {}),
        });
        toast.success('Usuario creado', 'El usuario ha sido registrado exitosamente');
      }
      setModalUsuario(false);
      limpiarFormulario();
      cargarUsuariosYRoles();
    } catch (e: any) {
      toast.error('Error', e.message || 'Error al guardar el usuario');
    } finally {
      hideLoading();
    }
  };

  const confirmarEliminarUsuario = (u: UsuarioAdmin) => {
    if (currentUser?.id === u.id) {
      toast.error('Acción no permitida', 'No puedes eliminar tu propio usuario en sesión');
      return;
    }
    setUsuarioAEliminar(u);
    setConfirmEliminar(true);
  };

  const ejecutarEliminarUsuario = async () => {
    if (!usuarioAEliminar) return;
    showLoading();
    try {
      await superadminService.eliminarUsuario(usuarioAEliminar.id);
      toast.success('Usuario eliminado', 'El usuario ha sido desincorporado del sistema');
      setConfirmEliminar(false);
      setUsuarioAEliminar(null);
      cargarUsuariosYRoles();
    } catch (e: any) {
      toast.error('Error al eliminar', e.message || 'No se pudo eliminar el usuario');
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscShield} titulo="Panel Superadministrador" descripcion="Gestión integral de credenciales, roles, bitácora de auditoría inmutable y base de datos" regresarA="/admin/panel" />

      {/* Tabs */}
      <div className="flex gap-2 border-b border-stroke pb-3 dark:border-stroke-dark">
        {[
          { id: 'usuarios', label: 'Gestión de Usuarios', icon: VscAccount },
          { id: 'permisos', label: 'Permisos por Módulo', icon: VscLock },
          { id: 'bitacora', label: 'Bitácora de Auditoría', icon: VscHistory },
          { id: 'backups', label: 'Copias de Seguridad (DB)', icon: VscDatabase },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-primary text-white shadow-btn'
                  : 'bg-white text-body-color hover:bg-gray-light dark:bg-dark dark:text-body-color-dark dark:hover:bg-gray-dark'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'permisos' && <MatrizPermisos />}

      {/* TAB 1: USUARIOS */}
      {activeTab === 'usuarios' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-black dark:text-white">Usuarios con Acceso</h2>
              <p className="text-xs text-body-color dark:text-body-color-dark">
                Colaboradores autorizados para operar en la plataforma ({usuarios.length})
              </p>
            </div>
            <button
              onClick={abrirModalCrear}
              className="btn btn-md btn-primary"
            >
              <VscAdd className="h-4 w-4" />
              <span>Nuevo Usuario</span>
            </button>
          </div>

          {errorCarga && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">{errorCarga}</p>
          )}

          <div className="overflow-hidden tarjeta">
            {cargandoUsuarios ? (
              <SkeletonTabla sinMarco filas={5} columnas={5} />
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                  <tr>
                    <th className="px-6 py-4">Usuario</th>
                    <th className="px-6 py-4">Correo o usuario</th>
                    <th className="px-6 py-4">Rol Asignado</th>
                    <th className="px-6 py-4">Fecha de Alta</th>
                    <th className="px-6 py-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                  {usuarios.map((u) => (
                    <tr key={u.id} className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30">
                      <td className="px-6 py-4 font-bold text-black dark:text-white">{u.nombre}</td>
                      <td className="px-6 py-4 font-mono text-body-color dark:text-body-color-dark">
                        {u.email || u.usuario}
                        {!u.email && <span className="ml-2 rounded-md bg-gray-100 px-1.5 py-0.5 font-fruitela text-[10px] font-bold text-gray-500 dark:bg-white/10 dark:text-gray-300">usuario + PIN</span>}
                        {u.bloqueado && <span className="ml-2 rounded-md bg-red-100 px-1.5 py-0.5 font-fruitela text-[10px] font-bold text-red-600 dark:bg-red-950/40 dark:text-red-400">Bloqueado</span>}
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary dark:bg-primary/20 dark:text-white">
                          {u.rol}
                        </span>
                        
                      </td>
                      <td className="px-6 py-4 text-body-color dark:text-body-color-dark">
                        {new Date(u.created_at).toLocaleDateString('es-BO')}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => abrirModalEditar(u)}
                            className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                            title="Editar"
                          >
                            <VscEdit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => confirmarEliminarUsuario(u)}
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                            title="Eliminar"
                          >
                            <VscTrash className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BITÁCORA */}
      {activeTab === 'bitacora' && (
        <div className="space-y-4">
          {stats && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="tarjeta p-4">
                <p className="text-[11px] font-bold uppercase text-body-color">Total Eventos</p>
                <p className="mt-1 text-2xl font-bold text-primary dark:text-white">{stats.total || 0}</p>
              </div>
              <div className="tarjeta p-4">
                <p className="text-[11px] font-bold uppercase text-body-color">Últimas 24h</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.ultimas_24h || 0}</p>
              </div>
              <div className="tarjeta p-4">
                <p className="text-[11px] font-bold uppercase text-body-color">Tablas Auditadas</p>
                <p className="mt-1 text-2xl font-bold text-black dark:text-white">{tablas.length}</p>
              </div>
              <div className="tarjeta p-4">
                <p className="text-[11px] font-bold uppercase text-body-color">Registros Filtrados</p>
                <p className="mt-1 text-2xl font-bold text-indigo-600">{totalBitacora}</p>
              </div>
            </div>
          )}

          {/* Filtros Bitácora */}
          <div className="flex flex-wrap items-center gap-3 tarjeta p-4">
            <select
              value={filtroTabla}
              onChange={(e) => {
                setFiltroTabla(e.target.value);
                setPagina(0);
              }}
              className="campo campo-sm"
            >
              <option value="">Todas las tablas</option>
              {tablas.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={filtroAccion}
              onChange={(e) => {
                setFiltroAccion(e.target.value);
                setPagina(0);
              }}
              className="campo campo-sm"
            >
              <option value="">Todas las acciones</option>
              {ACCIONES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Tabla Bitácora */}
          <div className="overflow-hidden tarjeta">
            {cargandoBitacora ? (
              <SkeletonTabla sinMarco filas={8} columnas={6} />
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                  <tr>
                    <th className="px-6 py-4">Fecha / Hora</th>
                    <th className="px-6 py-4">Acción</th>
                    <th className="px-6 py-4">Tabla</th>
                    <th className="px-6 py-4">ID Afectado</th>
                    <th className="px-6 py-4">Usuario</th>
                    <th className="px-6 py-4 text-right">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                  {registros.map((r) => (
                    <React.Fragment key={r.id}>
                      <tr className="transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30">
                        <td className="px-6 py-4 font-mono font-medium text-body-color dark:text-body-color-dark">
                          {new Date(r.fecha).toLocaleString('es-BO')}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              r.accion === 'INSERT'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'
                                : r.accion === 'UPDATE'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                                : r.accion === 'DELETE'
                                ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                : 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
                            }`}
                          >
                            {r.accion}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-black dark:text-white">
                          {r.tabla_afectada}
                        </td>
                        <td className="px-6 py-4 font-mono text-body-color dark:text-body-color-dark">
                          #{r.registro_id}
                        </td>
                        <td className="px-6 py-4 text-black dark:text-white">
                          {r.usuario_nombre || 'Sistema'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => setExpandido(expandido === r.id ? null : r.id)}
                            className="rounded-lg p-1 text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          >
                            {expandido === r.id ? (
                              <VscChevronUp className="h-4 w-4" />
                            ) : (
                              <VscChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                      </tr>
                      {expandido === r.id && (
                        <tr className="bg-gray-light/50 dark:bg-gray-dark/30">
                          <td colSpan={6} className="px-6 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                              <div>
                                <p className="font-bold text-red-500 mb-1">Estado Anterior:</p>
                                <pre className="p-3 bg-white dark:bg-black rounded-xl overflow-x-auto max-h-48 border border-stroke dark:border-stroke-dark text-[11px]">
                                  {JSON.stringify(r.datos_anteriores, null, 2) || 'null'}
                                </pre>
                              </div>
                              <div>
                                <p className="font-bold text-emerald-500 mb-1">Estado Nuevo:</p>
                                <pre className="p-3 bg-white dark:bg-black rounded-xl overflow-x-auto max-h-48 border border-stroke dark:border-stroke-dark text-[11px]">
                                  {JSON.stringify(r.datos_nuevos, null, 2) || 'null'}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BACKUPS */}
      {activeTab === 'backups' && (
        <div className="space-y-6">
          {cargandoBackups && !backupInfo ? (
            <div className="space-y-6">
              <SkeletonFormulario campos={4} />
              <SkeletonTabla filas={6} columnas={3} />
            </div>
          ) : backupInfo ? (
            <>
              <div className="tarjeta p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-body-color mb-4">
                  ⚙️ Configuración y Estado del Almacenamiento
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(backupInfo.config).map(([key, val]) => (
                    <div key={key} className="rounded-xl border border-stroke bg-gray-light/30 p-4 dark:border-stroke-dark dark:bg-gray-dark/30">
                      <p className="text-[10px] font-bold uppercase text-body-color mb-1">
                        {key.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs font-bold text-black dark:text-white">{val}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="tarjeta p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-body-color mb-4">
                  🗄️ Esquema y Tamaño de Tablas ({backupInfo.base_de_datos.nombre})
                </h3>
                <p className="text-xs font-semibold text-primary mb-3">
                  Tamaño Total en Disco: {backupInfo.base_de_datos.tamaño_total}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                      <tr>
                        <th className="px-6 py-3">Nombre de la Tabla</th>
                        <th className="px-6 py-3">Tamaño</th>
                        <th className="px-6 py-3">Columnas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stroke dark:divide-stroke-dark font-mono">
                      {backupInfo.base_de_datos.tablas.map((t) => (
                        <tr key={t.table_name}>
                          <td className="px-6 py-3 font-bold text-black dark:text-white">{t.table_name}</td>
                          <td className="px-6 py-3 text-emerald-600 font-bold">{t.size}</td>
                          <td className="px-6 py-3 text-body-color">{t.columnas}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-body-color">No se pudo cargar la información de la base de datos.</div>
          )}
        </div>
      )}

      {/* Modal Crear / Editar Usuario */}
      {modalUsuario && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-dark border border-stroke dark:border-stroke-dark animate-scaleIn">
            <div className="flex items-center justify-between border-b border-stroke pb-3 dark:border-stroke-dark">
              <h3 className="text-base font-bold text-black dark:text-white">
                {modoEdicion ? 'Editar Usuario' : 'Nuevo Usuario'}
              </h3>
              <button
                onClick={() => setModalUsuario(false)}
                className="text-gray-400 hover:text-black dark:hover:text-white cursor-pointer"
              >
                <VscClose className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarUsuario} className="space-y-4 pt-4 text-xs">
              <div>
                <label className="block font-bold text-black dark:text-white mb-1">
                  Nombre Completo <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej: Ana Morales"
                  required
                  className="campo"
                />
              </div>

              <div>
                <label className="block font-bold text-black dark:text-white mb-1">
                  Rol del Sistema <span className="text-red-500">*</span>
                </label>
                <select
                  value={rolId}
                  onChange={(e) => setRolId(e.target.value)}
                  required
                  className="campo"
                >
                  <option value="">-- Seleccionar Rol --</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {esRolComercial && (
                <div>
                  <label className="block font-bold text-black dark:text-white mb-1">
                    Usuario <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value.toLowerCase().replace(/\s/g, ''))}
                    placeholder="Ej: crojas"
                    autoCapitalize="none"
                    className="campo font-mono"
                  />
                  <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">Con este usuario y su PIN entra el comercial; no necesita correo.</p>
                </div>
              )}

              <div>
                <label className="block font-bold text-black dark:text-white mb-1">
                  Correo Electrónico {esRolComercial ? <span className="font-normal text-gray-400">(opcional)</span> : <span className="text-red-500">*</span>}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@greenfield.bo"
                  required={!esRolComercial}
                  className="campo"
                />
              </div>

              <div>
                <label className="block font-bold text-black dark:text-white mb-1">
                  {esRolComercial && !email.trim()
                    ? modoEdicion ? 'Nuevo PIN (dejar vacío para conservar)' : <>PIN <span className="text-red-500">*</span></>
                    : modoEdicion ? 'Nueva Contraseña (dejar vacío para conservar)' : 'Contraseña *'}
                </label>
                <div className="flex gap-2">
                  <input
                    type={esRolComercial && !email.trim() ? 'text' : 'password'}
                    inputMode={esRolComercial && !email.trim() ? 'numeric' : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={esRolComercial && !email.trim() ? '4 a 6 dígitos' : modoEdicion ? '••••••••' : 'Mínimo 6 caracteres'}
                    required={!modoEdicion}
                    className="campo font-mono"
                  />
                  {esRolComercial && !email.trim() && (
                    <button type="button" onClick={() => setPassword(String(Math.floor(100000 + Math.random() * 900000)))} className="btn btn-md btn-secondary shrink-0">
                      Generar
                    </button>
                  )}
                </div>
                {esRolComercial && !email.trim() && <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">Anótalo y entrégaselo al comercial: después no se puede ver. Si lo olvida, aquí mismo le pones uno nuevo (también lo desbloquea).</p>}
              </div>

              <div>
                <label className="block font-bold text-black dark:text-white mb-1">Persona vinculada (Personal)</label>
                <select value={personalId} onChange={(e) => setPersonalId(e.target.value)} className="campo">
                  <option value="">Sin vincular</option>
                  {personal.map((p) => {
                    const ocupada = !!p.usuario_id && String(p.usuario_id) !== String(usuarioEditId ?? '');
                    return (
                      <option key={p.id} value={p.id} disabled={ocupada}>
                        {p.nombre}{p.cargo ? ` · ${p.cargo}` : ''}{ocupada ? ' (ya vinculada a otro usuario)' : ''}
                      </option>
                    );
                  })}
                </select>
                <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">
                  Opcional. Une al usuario con su ficha de Personal (C.I., cargo, zona). Si a esa persona se le entrega una camioneta con acta, le aparecerá en Mi Vehículo.
                </p>
              </div>

              <div className="flex justify-end gap-2 border-t border-stroke pt-4 dark:border-stroke-dark">
                <button
                  type="button"
                  onClick={() => setModalUsuario(false)}
                  className="btn btn-md btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-md btn-primary"
                >
                  {modoEdicion ? 'Guardar Cambios' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      <ConfirmModal
        isOpen={confirmEliminar}
        onCancel={() => setConfirmEliminar(false)}
        onConfirm={ejecutarEliminarUsuario}
        title="¿Eliminar Usuario?"
        message={`¿Estás seguro de revocar permanentemente el acceso a ${usuarioAEliminar?.nombre} (${usuarioAEliminar?.email || usuarioAEliminar?.usuario})?`}
        confirmText="Eliminar Usuario"
        confirmVariant="danger"
      />
    </div>
  );
};
