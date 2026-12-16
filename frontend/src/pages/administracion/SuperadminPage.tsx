import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams } from 'react-router-dom';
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
import { TablaDatos, BotonFila, EstadoPill, TonoFila } from '../../components/ui/TablaDatos';
import { VscShield, VscAccount, VscHistory, VscAdd, VscEdit, VscTrash, VscChevronDown, VscChevronUp, VscClose } from 'react-icons/vsc';
import { Boton, BotonIcono } from '../../components/ui/Boton';

const ACCIONES = ['INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'PERMISO_ROL', 'PERMISO_USUARIO'];

export const SuperadminPage: React.FC = () => {
  const { showLoading, hideLoading } = useLoading();
  const { user: currentUser } = useAuth();
  const toast = useToast();

  // La sección viene de la dirección: /admin/superadmin/usuarios, /permisos, /bitacora o /backups (la lista está en el menú)
  const { tab } = useParams<{ tab?: string }>();
  const activeTab = (['usuarios', 'permisos', 'bitacora', 'backups'].includes(tab ?? '') ? tab : 'usuarios') as 'usuarios' | 'permisos' | 'bitacora' | 'backups';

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
    document.title = 'Administración';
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
      setErrorCarga('No se pudieron cargar todos los datos. Recarga la página; si el problema continúa, avisa al administrador.');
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

  const tonoAccion = (a: string): TonoFila => (a === 'INSERT' ? 'ok' : a === 'UPDATE' ? 'info' : a === 'DELETE' ? 'peligro' : 'primario');

  return (
    <div className="space-y-6 font-fruitela">
      <EncabezadoPagina icono={VscShield} titulo="Administración" regresarA="/admin/panel" />

      {/* La lista de secciones (usuarios, permisos, bitácora, copias) está en el menú, pegada al módulo Administración */}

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
            <Boton
              onClick={abrirModalCrear}
            >
              <VscAdd className="h-4 w-4" />
              <span>Nuevo Usuario</span>
            </Boton>
          </div>

          {errorCarga && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">{errorCarga}</p>
          )}

          <TablaDatos
            filas={usuarios}
            cargando={cargandoUsuarios}
            clave={(u) => u.id}
            busqueda={(u) => `${u.nombre} ${u.email ?? ''} ${u.usuario ?? ''} ${u.rol ?? ''}`}
            placeholder="Buscar usuario, correo o rol..."
            iconoVacio={VscAccount}
            vacio="No hay usuarios registrados"
            nombre="usuarios"
            colorFila={(u) => (u.bloqueado ? 'peligro' : 'ok')}
            columnas={[
              { titulo: 'Usuario', render: (u) => <span className="font-bold">{u.nombre}</span> },
              {
                titulo: 'Correo o usuario',
                render: (u) => (
                  <span className="font-mono text-body-color dark:text-body-color-dark">
                    {u.email || u.usuario}
                    {!u.email && <span className="ml-2 rounded-md bg-gray-100 px-1.5 py-0.5 font-fruitela text-[10px] font-bold text-gray-500 dark:bg-white/10 dark:text-gray-300">usuario + PIN</span>}
                    {u.bloqueado && <span className="ml-2 rounded-md bg-red-100 px-1.5 py-0.5 font-fruitela text-[10px] font-bold text-red-600 dark:bg-red-950/40 dark:text-red-400">Bloqueado</span>}
                  </span>
                ),
              },
              { titulo: 'Rol Asignado', render: (u) => <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary dark:bg-primary/20 dark:text-white">{u.rol}</span> },
              { titulo: 'Fecha de Alta', render: (u) => <span className="text-body-color dark:text-body-color-dark">{new Date(u.created_at).toLocaleDateString('es-BO')}</span> },
            ]}
            acciones={(u) => (
              <>
                <BotonFila icono={VscEdit} titulo="Editar" tono="aviso" onClick={() => abrirModalEditar(u)} />
                <BotonFila icono={VscTrash} titulo="Eliminar" tono="peligro" onClick={() => confirmarEliminarUsuario(u)} />
              </>
            )}
          />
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
          <TablaDatos
            filas={registros}
            cargando={cargandoBitacora}
            clave={(r) => r.id}
            nombre="registros"
            porPagina={15}
            iconoVacio={VscHistory}
            vacio="No hay eventos en la bitácora con esos filtros"
            colorFila={(r) => tonoAccion(r.accion)}
            tituloAcciones="Detalle"
            detalleFila={(r) =>
              expandido === r.id ? (
                <div className="grid grid-cols-1 gap-4 font-mono text-xs md:grid-cols-2">
                  <div>
                    <p className="mb-1 font-bold text-red-500">Estado Anterior:</p>
                    <pre className="max-h-48 overflow-x-auto rounded-xl border border-stroke bg-white p-3 text-[11px] dark:border-stroke-dark dark:bg-black">{JSON.stringify(r.datos_anteriores, null, 2) || 'null'}</pre>
                  </div>
                  <div>
                    <p className="mb-1 font-bold text-emerald-500">Estado Nuevo:</p>
                    <pre className="max-h-48 overflow-x-auto rounded-xl border border-stroke bg-white p-3 text-[11px] dark:border-stroke-dark dark:bg-black">{JSON.stringify(r.datos_nuevos, null, 2) || 'null'}</pre>
                  </div>
                </div>
              ) : null
            }
            columnas={[
              { titulo: 'Fecha / Hora', render: (r) => <span className="font-mono font-medium text-body-color dark:text-body-color-dark">{new Date(r.fecha).toLocaleString('es-BO')}</span> },
              { titulo: 'Acción', render: (r) => <EstadoPill tono={tonoAccion(r.accion)}>{r.accion}</EstadoPill> },
              { titulo: 'Tabla', render: (r) => <span className="font-mono font-bold">{r.tabla_afectada}</span> },
              { titulo: 'ID Afectado', render: (r) => <span className="font-mono text-body-color dark:text-body-color-dark">#{r.registro_id}</span> },
              { titulo: 'Usuario', render: (r) => r.usuario_nombre || 'Sistema' },
            ]}
            acciones={(r) => (
              <BotonFila icono={expandido === r.id ? VscChevronUp : VscChevronDown} titulo={expandido === r.id ? 'Ocultar detalle' : 'Ver detalle'} tono="info" onClick={() => setExpandido(expandido === r.id ? null : r.id)} />
            )}
          />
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
                <TablaDatos
                  sinMarco
                  filas={backupInfo.base_de_datos.tablas}
                  clave={(t) => t.table_name}
                  busqueda={(t) => t.table_name}
                  placeholder="Buscar tabla..."
                  nombre="tablas"
                  porPagina={15}
                  columnas={[
                    { titulo: 'Nombre de la Tabla', render: (t) => <span className="font-mono font-bold">{t.table_name}</span> },
                    { titulo: 'Tamaño', render: (t) => <span className="font-mono font-bold text-emerald-600">{t.size}</span> },
                    { titulo: 'Columnas', render: (t) => <span className="font-mono text-body-color">{t.columnas}</span> },
                  ]}
                />
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-body-color">No se pudo cargar la información de la base de datos.</div>
          )}
        </div>
      )}

      {/* Modal Crear / Editar Usuario */}
      {modalUsuario && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-dark border border-stroke dark:border-stroke-dark animate-scaleIn">
            <div className="flex items-center justify-between border-b border-stroke pb-3 dark:border-stroke-dark">
              <h3 className="text-base font-bold text-black dark:text-white">
                {modoEdicion ? 'Editar Usuario' : 'Nuevo Usuario'}
              </h3>
              <BotonIcono etiqueta="Cerrar" tamano="sm"
                onClick={() => setModalUsuario(false)}
              >
                <VscClose className="h-5 w-5" />
              </BotonIcono>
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
                    <Boton type="button" onClick={() => setPassword(String(Math.floor(100000 + Math.random() * 900000)))} variante="secondary" className="shrink-0">
                      Generar
                    </Boton>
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
                <Boton
                  type="button"
                  onClick={() => setModalUsuario(false)}
                  variante="secondary"
                >
                  Cancelar
                </Boton>
                <Boton
                  type="submit"
                >
                  {modoEdicion ? 'Guardar Cambios' : 'Crear Usuario'}
                </Boton>
              </div>
            </form>
          </div>
        </div>,
        document.body,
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
