import React from 'react';
import { Users, DollarSign, CircleAlert as AlertCircle, Package, Building2, ShoppingBag, ClipboardList } from 'lucide-react';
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
import { withBase } from '../../lib/withBase';

type DashboardData =
  | { mode: 'f3d'; counts: Awaited<ReturnType<typeof getPlatformCounts>> }
  | { mode: 'customer'; orders: any[] }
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
  const isManager = hasRole(ROLE_NAMES.MANAGER);
  const isCustomer = hasRole(ROLE_NAMES.CUSTOMER);
  const scope = useTenantScope();

  const { data, isLoading, error, reload } = useData<DashboardData | null>(
    async () => {
      if (!profile || (!isCustomer && scope.loading)) return null;

      if (isF3D) {
        const counts = await getPlatformCounts();
        return { mode: 'f3d', counts };
      }

      if (isCustomer) {
        const orders = await getOrders(null);
        return { mode: 'customer', orders: orders ?? [] };
      }

      if (!scope.clientId) {
        return { mode: 'tenant', profiles: [], orders: [], products: [], payments: [] };
      }

      const [profiles, orders, products, payments] = await Promise.all([
        getProfiles(scope.clientId),
        getOrders(scope.clientId),
        getProducts(scope.clientId),
        isManager ? Promise.resolve([]) : getPayments(scope.clientId),
      ]);

      return {
        mode: 'tenant',
        profiles: profiles ?? [],
        orders: orders ?? [],
        products: products ?? [],
        payments: payments ?? [],
      };
    },
    [profile?.id, isF3D, isManager, isCustomer, scope.clientId, scope.loading]
  );

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />;
  if ((!isCustomer && scope.loading) || isLoading) return <LoadingSpinner message="Cargando estadísticas..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  if (!isF3D && !isCustomer && !scope.clientId) {
    return (
      <Card className="p-5 sm:p-6">
        <h2 className="mb-2 text-xl font-semibold text-ink">Perfil sin empresa</h2>
        <p className="text-sm text-ink-muted">
          Tu usuario no tiene una empresa asignada. Un administrador debe asignarte a una tienda.
        </p>
      </Card>
    );
  }

  if (data?.mode === 'f3d') {
    const counts = data.counts;
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Empresas"
          value={counts.clients}
          subtitle="Tenants en la plataforma"
          icon={Building2}
        />
        <StatCard
          title="Usuarios"
          value={counts.users}
          subtitle="Cuentas registradas"
          icon={Users}
        />
        <StatCard
          title="Productos"
          value={counts.products}
          subtitle="Catálogo global"
          icon={Package}
        />
        <StatCard
          title="Pedidos"
          value={counts.orders}
          subtitle={`${counts.pendingOrders} pendientes`}
          icon={ShoppingBag}
        />
      </div>
    );
  }

  if (data?.mode === 'customer') {
    const orders = data.orders;
    const pending = orders.filter((order: any) => order.status === 'PENDING').length;
    const delivered = orders.filter((order: any) => order.status === 'DELIVERED').length;
    const totalSpent = orders.reduce(
      (sum: number, order: any) => sum + Number(order.total ?? 0),
      0
    );

    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pedidos"
          value={orders.length}
          subtitle="Todas las empresas"
          icon={ShoppingBag}
        />
        <StatCard
          title="Pendientes"
          value={pending}
          subtitle="Por confirmar o producir"
          icon={ClipboardList}
        />
        <StatCard
          title="Entregados"
          value={delivered}
          subtitle="Pedidos completados"
          icon={Package}
        />
        <StatCard
          title="Total comprado"
          value={formatMoney(totalSpent)}
          subtitle="Suma de tus pedidos"
          icon={DollarSign}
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
  const pendingOrders = data.orders.filter((order: any) => order.status === 'PENDING').length;
  const paidRevenue = data.payments
    .filter((payment: any) => payment.status === 'PAID')
    .reduce((sum: number, payment: any) => sum + Number(payment.amount ?? 0), 0);

  return (
    <div className="space-y-4">
      <div
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
          isManager ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
        }`}
      >
        <StatCard
          title="Usuarios activos"
          value={activeUsers}
          subtitle={`${data.profiles.length} totales`}
          icon={Users}
        />
        <StatCard
          title="Pedidos del mes"
          value={monthlyOrders}
          subtitle={`${data.orders.length} históricos`}
          icon={ShoppingBag}
        />
        {isManager && (
          <StatCard
            title="Pedidos pendientes"
            value={pendingOrders}
            subtitle="Por confirmar o producir"
            icon={ClipboardList}
          />
        )}
        {isManager && (
          <StatCard
            title="Stock crítico"
            value={lowStock}
            subtitle="Productos con menos de 10 unidades"
            icon={AlertCircle}
          />
        )}
        <StatCard
          title="Productos activos"
          value={activeProducts}
          subtitle="Catálogo de la tienda"
          icon={Package}
        />
        {!isManager && (
          <StatCard
            title="Ingresos pagados"
            value={formatMoney(paidRevenue)}
            subtitle={`${data.payments.filter((p: any) => p.status === 'PAID').length} pagos`}
            icon={DollarSign}
          />
        )}
      </div>

      {!isManager && lowStock > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-warning/25 bg-warning/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={18}
              className="mt-0.5 flex-shrink-0 text-warning"
              aria-hidden="true"
            />
            <p className="text-sm text-ink">
              <span className="font-medium">{lowStock} producto(s)</span> con menos de 10 unidades
              en el inventario.
            </p>
          </div>
          <a
            href={withBase('/admin')}
            className="whitespace-nowrap text-sm font-medium text-brand-strong hover:underline"
          >
            Revisar inventario
          </a>
        </div>
      )}
    </div>
  );
};
