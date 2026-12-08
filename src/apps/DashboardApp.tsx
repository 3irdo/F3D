import React from 'react';
import { ReactDashboardLayout } from '../layouts/ReactDashboardLayout';
import { PageHeader } from '../components/ui/PageHeader';
import { DashboardStats } from '../components/dashboard/DashboardStats';
import { QuickActions } from '../components/dashboard/QuickActions';
import { RecentActivity } from '../components/dashboard/RecentActivity';

import { useAuth, ROLE_NAMES } from '../context/AuthContext';

const DashboardContent: React.FC = () => {
  const { hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Fraktal 3D"
        title="Panel"
        description={
          isF3D
            ? 'Vista general de la plataforma: empresas, usuarios, catálogo y pedidos.'
            : 'Resumen de tu empresa: usuarios, pedidos, catálogo e ingresos.'
        }
      />
      <DashboardStats />
      <QuickActions />
      <RecentActivity />
    </div>
  );
};

export const DashboardApp: React.FC = () => {
  return (
    <ReactDashboardLayout
      currentPath="/dashboard"
      allowedRoles={[ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER]}
    >
      <DashboardContent />
    </ReactDashboardLayout>
  );
};
