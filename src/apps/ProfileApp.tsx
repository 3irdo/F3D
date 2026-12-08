import React from 'react';
import { ReactDashboardLayout } from '../layouts/ReactDashboardLayout';
import { ProfileInfo } from '../components/profile/ProfileInfo';

import { ROLE_NAMES } from '../context/AuthContext';

export const ProfileApp: React.FC = () => {
  return (
    <ReactDashboardLayout currentPath="/profile" allowedRoles={[ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER]}>
      <div className="max-w-3xl mx-auto">
        <ProfileInfo />
      </div>
    </ReactDashboardLayout>
  );
};
