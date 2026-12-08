import React from 'react';
import { Users, DollarSign, CircleAlert as AlertCircle, Package, Building2, ShoppingBag } from 'lucide-react';
import { StatCard } from '../ui/StatCard';
import { Card } from '../ui/Card';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import { getProfiles } from '../../lib/api/profiles';
import { getProducts } from '../../lib/api/products';
import { getPayments } from '../../lib/api/payments';
import { getOrders } from '../../lib/api/orders';
import { getPlatformCounts } from '../../lib/api/platform';
import { formatMoney } from '../../lib/labels';

type DashboardData =
  | { mode: 'f3d'; counts: Awaited<ReturnType<typeof getPlatformCounts>> }
  | {
      mode: 'tenant';
      profiles: any[];
      orders: any[];
      products: any[];
      payments: any[];
    }

export const DashboardStats: React.FC = () => {
  const { profile, hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);
  const scope = useTenantScope();

  const { data, isLoading, error, reload } = useData<DashboardData | null>(
    async () => {
      if (!profile || scope.loading) return null;

      if (isF3D) {
        const counts = await getPlatformCounts();
        return { mode: 'f3d', counts };
      }

      if (!scope.clientId) {
        return { mode: 'tenant', profiles: [], orders: [], products: [], payments: [] };
      }

      const [profiles, orders, products, payments] = await Promise.all([
        getProfiles(scope.clientId),
        getOrders(scope.clientId),
        getProducts(scope.clientId),
        getPayments(scope.clientId),
      ]);

      return {
        mode: 'tenant',
        profiles: profiles ?? [],
        orders: orders ?? [],
        products: products ?? [],
        payments: payments ?? [],
      };
    },
    [profile?.id, isF3D, scope.clientId, scope.loading]
  );

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />;
  if (scope.loading || isLoading) return <LoadingSpinner message="Cargando estadísticas..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  if (!isF3D && !scope.clientId) {
    return (
      <Card className="mb-8">
        <h2 className="text-xl font-bold text-primary-dark mb-2">Perfil sin empresa</h2>
        <p className="text-text-secondary">
          Tu usuario no tiene una empresa asignada. Un administrador debe asignarte a una tienda.
        </p>
      </Card>
    );
  }

  if (data?.mode === 'f3d') {
    const counts = data.counts;
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Empresas"
          value={counts.clients}
          subtitle="Tenants en la plataforma"
          icon={Building2}
          color="primary"
        />
        <StatCard
          title="Usuarios"
          value={counts.users}
          subtitle="Cuentas registradas"
          icon={Users}
          color="primary"
        />
        <StatCard
          title="Productos"
          value={counts.products}
          subtitle="Catálogo global"
          icon={Package}
          color="primary"
        />
        <StatCard
          title="Pedidos"
          value={counts.orders}
          subtitle={`${counts.pendingOrders} pendientes`}
          icon={ShoppingBag}
          color="yellow"
        />
      </div>
    );
  }

  if (data?.mode !== 'tenant') return null;

  const now = new Date();
  const activeUsers = data.profiles.filter((u: any) => u.is_active !== false).length;
  const monthlyOrders = data.orders.filter((order: any) => {
    if (!order.created_at) return false;
    const date = new Date(order.created_at);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).length;
  const lowStock = data.products.filter((product: any) => Number(product.stock ?? 0) < 10).length;
  const activeProducts = data.products.filter((product: any) => product.is_active !== false).length;
  const paidRevenue = data.payments
    .filter((payment: any) => payment.status === 'PAID')
    .reduce((sum: number, payment: any) => sum + Number(payment.amount ?? 0), 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6 mb-8">
      <StatCard
        title="Usuarios activos"
        value={activeUsers}
        subtitle={`${data.profiles.length} totales`}
        icon={Users}
        color="primary"
      />
      <StatCard
        title="Pedidos del mes"
        value={monthlyOrders}
        subtitle={`${data.orders.length} históricos`}
        icon={ShoppingBag}
        color="yellow"
      />
      <StatCard
        title="Stock crítico"
        value={lowStock}
        subtitle="Productos con menos de 10 unidades"
        icon={AlertCircle}
        color="primary"
      />
      <StatCard
        title="Productos activos"
        value={activeProducts}
        subtitle="Catálogo de la tienda"
        icon={Package}
        color="primary"
      />
      <StatCard
        title="Ingresos pagados"
        value={formatMoney(paidRevenue)}
        subtitle={`${data.payments.filter((p: any) => p.status === 'PAID').length} pagos`}
        icon={DollarSign}
        color="yellow"
      />
    </div>
  );
};
