import React from 'react';
import { ReactDashboardLayout } from '../layouts/ReactDashboardLayout';
import { TrainingCalendar } from '../components/trainings/TrainingCalendar';

import { ROLE_NAMES } from '../context/AuthContext';

export const TrainingApp: React.FC = () => {
  return (
    <ReactDashboardLayout currentPath="/training" allowedRoles={[ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.CUSTOMER]}>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100/50 p-6 md:p-8">
        <TrainingCalendar />
      </div>
    </ReactDashboardLayout>
  );
};
