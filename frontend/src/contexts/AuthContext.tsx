import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { notificacionesService } from '../services/notificaciones/notificaciones.service';
import { authService } from '../services/auth/auth.service';
import {
  pedirAlmacenamientoPersistente,
  recuperarSesionDeRespaldo,
  restaurarSesionRecordada,
} from '../services/auth/sesion';

interface User {
  id: number;
  nombre: string;
  email?: string | null;
  usuario?: string | null;
  rol: string;
  permisos?: string[];
  debe_cambiar_clave?: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  tienePermiso: (clave: string) => boolean;
  refrescarPermisos: () => Promise<void>;
  completarCambioClave: (nueva: string) => Promise<void>;
  login: (identificador: string, password: string, recordar?: boolean) => Promise<void>;
  logout: () => void;
}

const usuarioGuardado = (): User | null => {
  try {
    return JSON.parse(sessionStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const esErrorDeSesion = (error: unknown) => {
  const status = (error as { status?: number } | null)?.status;
  return status === 401 || status === 403 || (error as Error | null)?.message === 'Sesión expirada o no autenticado';
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const aplicar = (userData: User) => {
      setUser(userData);
      if (!userData.debe_cambiar_clave) notificacionesService.tomarDispositivo();
    };

    const checkAuth = async () => {
      pedirAlmacenamientoPersistente();
      try {
        await recuperarSesionDeRespaldo();
        restaurarSesionRecordada();
        if (!sessionStorage.getItem('token')) return;

        const guardado = usuarioGuardado();
        if (guardado) {
          setUser(guardado);
          setLoading(false);
          authService
            .getMe()
            .then(aplicar)
            .catch(() => undefined);
          return;
        }
        aplicar(await authService.getMe());
      } catch (error) {
        if (esErrorDeSesion(error)) authService.logout();
        else console.error('No se pudo verificar la sesión:', error);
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
    } catch {}
  };

  const completarCambioClave = async (nueva: string) => {
    await authService.cambiarClave(nueva);
    setUser(await authService.getMe());
    notificacionesService.tomarDispositivo();
  };

  const logout = () => {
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
