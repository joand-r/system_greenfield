import React from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { DashboardVehiculosPage } from './DashboardVehiculosPage';
import { VehiculosHubPage } from './VehiculosHubPage';

export const VehiculosInicioPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  return tienePermiso('dashboard_vehiculos') ? (
    <DashboardVehiculosPage regresarA="/admin/panel" />
  ) : (
    <VehiculosHubPage />
  );
};

export default VehiculosInicioPage;
