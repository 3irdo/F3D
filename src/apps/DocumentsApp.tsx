import React from 'react';
import { ReactDashboardLayout } from '../layouts/ReactDashboardLayout';
import { DocumentManager } from '../components/documents/DocumentManager';

import { ROLE_NAMES } from '../context/AuthContext';

export const DocumentsApp: React.FC = () => {
  return (
    <ReactDashboardLayout currentPath="/documents" allowedRoles={[ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER]}>
      <DocumentManager />
    </ReactDashboardLayout>
  );
};
