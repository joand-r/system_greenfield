import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { LoadingProvider, useLoading } from './contexts/LoadingContext';
import { Loading } from './components/ui/Loading';
import { ToastContainer } from './components/ui/Toast';
import { AppRoutes } from './routes/AppRoutes';

const GlobalLoadingOverlay: React.FC = () => {
  const { isLoading, mensaje } = useLoading();
  return isLoading ? <Loading mensaje={mensaje} /> : null;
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
              <AppRoutes />
            </ToastProvider>
          </LoadingProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

export default App;
