import React from 'react';
import { ReactDashboardLayout } from '../layouts/ReactDashboardLayout';
import { InventoryManagement } from '../components/admin/InventoryManagement';
import { UserManagement } from '../components/admin/UserManagement';
import { TenantManagement } from '../components/admin/TenantManagement';

import { ROLE_NAMES, useAuth } from '../context/AuthContext';

const AdminSections: React.FC = () => {
  const { hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);

  return (
    <div className="space-y-8">
      {isF3D && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100/50 p-6 md:p-8">
          <TenantManagement />
        </div>
      )}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100/50 p-6 md:p-8">
        <InventoryManagement />
      </div>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100/50 p-6 md:p-8">
        <UserManagement />
      </div>
    </div>
  );
};

export const AdminApp: React.FC = () => {
  return (
    <ReactDashboardLayout currentPath="/admin" allowedRoles={[ROLE_NAMES.F3D, ROLE_NAMES.ADMIN]}>
      <AdminSections />
    </ReactDashboardLayout>
  );
};
