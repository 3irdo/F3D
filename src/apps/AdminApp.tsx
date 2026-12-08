import React from 'react';
import { ReactDashboardLayout } from '../layouts/ReactDashboardLayout';
import { PageHeader } from '../components/ui/PageHeader';
import { InventoryManagement } from '../components/admin/InventoryManagement';
import { CategoryManager } from '../components/admin/CategoryManager';
import { UserManagement } from '../components/admin/UserManagement';
import { TenantManagement } from '../components/admin/TenantManagement';

import { ROLE_NAMES, useAuth } from '../context/AuthContext';

const AdminSections: React.FC = () => {
  const { hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Plataforma"
        title="Administración"
        description="Gestiona el catálogo, las categorías, los usuarios y las empresas de la plataforma."
      />
      <div className="space-y-8">
        {isF3D && (
          <section className="space-y-6 border-t border-line pt-8 first:border-t-0 first:pt-0">
            <TenantManagement />
          </section>
        )}
        <section className="space-y-6 border-t border-line pt-8 first:border-t-0 first:pt-0">
          <InventoryManagement />
        </section>
        <section className="space-y-6 border-t border-line pt-8 first:border-t-0 first:pt-0">
          <CategoryManager />
        </section>
        <section className="space-y-6 border-t border-line pt-8 first:border-t-0 first:pt-0">
          <UserManagement />
        </section>
      </div>
    </div>
  );
};

export const AdminApp: React.FC = () => {
  return (
    <ReactDashboardLayout currentPath="/admin" allowedRoles={[ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER]}>
      <AdminSections />
    </ReactDashboardLayout>
  );
};
