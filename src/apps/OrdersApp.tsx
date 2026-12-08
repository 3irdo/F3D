import React from 'react';
import { ReactDashboardLayout } from '../layouts/ReactDashboardLayout';
import { OrdersManager } from '../components/orders/OrdersManager';

import { ROLE_NAMES } from '../context/AuthContext';

export const OrdersApp: React.FC = () => {
  return (
    <ReactDashboardLayout currentPath="/orders" allowedRoles={[ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER]}>
      <OrdersManager />
    </ReactDashboardLayout>
  );
};
