import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { notificacionesService } from '../services/notificaciones.service';
import { authService } from '../services/auth.service';
import { restaurarSesionRecordada } from '../services/sesion';

interface User {
  id: number;
  nombre: string;
  email?: string | null;
  /** Nombre de usuario (sirve, igual que el correo, para entrar) */
  usuario?: string | null;
  rol: string;
  /** claves de los módulos a los que puede ingresar (el Administrador entra a todos) */
  permisos?: string[];
  /** Su clave es temporal (la generó un administrador): debe elegir una nueva antes de usar el sistema */
  debe_cambiar_clave?: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  /** ¿puede ingresar a este módulo? (clave de la matriz de permisos) */
  tienePermiso: (clave: string) => boolean;
  /** vuelve a pedir al servidor los permisos del usuario */
  refrescarPermisos: () => Promise<void>;
  /** Cambio obligatorio de la clave temporal: guarda la nueva y deja entrar al sistema */
  completarCambioClave: (nueva: string) => Promise<void>;
  login: (identificador: string, password: string, recordar?: boolean) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        restaurarSesionRecordada();
        const token = sessionStorage.getItem('token');
        if (token) {
          const userData = await authService.getMe();
          setUser(userData);
          if (!userData.debe_cambiar_clave) notificacionesService.tomarDispositivo();
        }
      } catch (error) {
        console.error('Error al verificar sesión:', error);
        authService.logout();
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (identificador: string, password: string, recordar = false) => {
    const response = await authService.login(identificador, password, recordar);
    setUser(response.user);
    if (!response.user.debe_cambiar_clave) notificacionesService.tomarDispositivo();
  };

  const tienePermiso = (clave: string) => {
    if (!user) return false;
    if (user.rol === 'Administrador') return true;
    return !!user.permisos?.includes(clave);
  };

  const refrescarPermisos = async () => {
    try {
      setUser(await authService.getMe());
    } catch {
      /* si falla se conserva lo que ya hay */
    }
  };

  const completarCambioClave = async (nueva: string) => {
    await authService.cambiarClave(nueva);
    setUser(await authService.getMe());
    notificacionesService.tomarDispositivo();
  };

  const logout = () => {
    // Primero se avisa al servidor (aún hay token) para que este dispositivo deje de recibir los avisos de este usuario;
    // si tarda más de 1.5 s se cierra igual.
    Promise.race([notificacionesService.soltarDispositivo(), new Promise((r) => setTimeout(r, 1500))]).finally(() => {
      authService.logout();
      setUser(null);
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isSuperAdmin: user?.rol === 'Administrador',
        tienePermiso,
        refrescarPermisos,
        completarCambioClave,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
}
