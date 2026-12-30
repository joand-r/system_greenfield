import React from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { LoadingProvider, useLoading } from './contexts/LoadingContext';
import { Loading } from './components/ui/Loading';
import { ToastContainer } from './components/ui/Toast';
import { LimiteDeErrores } from './components/ui/LimiteDeErrores';
import { AppRoutes } from './routes/AppRoutes';

const GlobalLoadingOverlay: React.FC = () => {
  const { isLoading, mensaje } = useLoading();
  return isLoading ? <Loading mensaje={mensaje} /> : null;
};

const RutasConLimite: React.FC = () => {
  const { pathname } = useLocation();
  return (
    <LimiteDeErrores reiniciarCon={pathname}>
      <AppRoutes />
    </LimiteDeErrores>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <LoadingProvider>
            <ToastProvider>
              <GlobalLoadingOverlay />
              <ToastContainer />
              <RutasConLimite />
            </ToastProvider>
          </LoadingProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

export default App;
