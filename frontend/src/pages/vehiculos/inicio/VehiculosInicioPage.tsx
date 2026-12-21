import React from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { DashboardVehiculosPage } from './DashboardVehiculosPage';
import { VehiculosHubPage } from './VehiculosHubPage';

/**
 * Inicio de Vehículos: su dashboard (gasto en mantenimiento, taller y alertas).
 * Quien no tiene el permiso del dashboard ve, en su lugar, el menú con los submódulos a los que sí puede entrar.
 */
export const VehiculosInicioPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  return tienePermiso('dashboard_vehiculos') ? <DashboardVehiculosPage regresarA="/admin/panel" /> : <VehiculosHubPage />;
};

export default VehiculosInicioPage;
