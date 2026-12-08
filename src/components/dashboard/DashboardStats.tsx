import React from 'react';
import { Users, DollarSign, CircleAlert as AlertCircle, Package, Building2, ShoppingBag, ArrowRight } from 'lucide-react';
import { StatCard } from '../ui/StatCard';
import { Card } from '../ui/Card';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useData } from '../../hooks/useData';
import { withBase } from '../../lib/withBase';
import { getUsers } from '../../lib/api/users';
import { getProducts } from '../../lib/api/products';
import { getPayments } from '../../lib/api/payments';
import { getClients } from '../../lib/api/clients';
import { getPlatformCounts } from '../../lib/api/platform';

export const DashboardStats: React.FC = () => {
  const { profile, hasRole } = useAuth();
  const clientId = profile?.client_id;
  const isF3D = hasRole(ROLE_NAMES.F3D);

  const { data: users, isLoading: l1 } = useData(
    () => clientId ? getUsers(clientId) : Promise.resolve([]),
    [clientId]
  );
  const { data: products, isLoading: l2 } = useData(
    () => isF3D ? getProducts() : clientId ? getProducts(clientId) : Promise.resolve([]),
    [clientId, isF3D]
  );
  const { data: payments, isLoading: l3 } = useData(
    () => clientId ? getPayments(clientId) : Promise.resolve([]),
    [clientId]
  );
  const { data: clients, isLoading: l4 } = useData(
    () => isF3D ? getClients() : Promise.resolve([]),
    [isF3D]
  );
  const { data: platformCounts, isLoading: l5 } = useData(
    () => isF3D ? getPlatformCounts() : Promise.resolve(null),
    [isF3D]
  );

  if (isF3D) {
    if (l2 || l4 || l5) return <LoadingSpinner message="Cargando panel F3D..." />;

    return (
      <div className="space-y-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Empresas" value={clients?.length ?? 0} subtitle="Tenants activos" icon={Building2} color="primary" />
          <StatCard title="Productos" value={products?.length ?? 0} subtitle="Catálogo global" icon={Package} color="primary" />
          <StatCard title="Usuarios" value={platformCounts?.users ?? 0} subtitle="Cuentas registradas" icon={Users} color="primary" />
          <StatCard title="Pedidos" value={platformCounts?.orders ?? 0} subtitle="Todos los tenants" icon={ShoppingBag} color="yellow" />
        </div>

        <Card>
          <h2 className="text-2xl font-bold text-primary-dark mb-2">Panel F3D</h2>
          <p className="text-text-secondary mb-5">
            Administra empresas, catálogo y pedidos de toda la plataforma.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={withBase('admin')}
              className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-light text-white font-semibold px-5 py-2.5 rounded-lg transition-colors"
            >
              Administrar plataforma
              <ArrowRight size={16} />
            </a>
            <a
              href={withBase('store')}
              className="inline-flex items-center justify-center gap-2 border border-primary text-primary hover:bg-primary hover:text-white font-semibold px-5 py-2.5 rounded-lg transition-colors"
            >
              Ver tienda
            </a>
          </div>
        </Card>
      </div>
    );
  }

  if (!clientId) {
    return (
      <Card className="mb-8">
        <h2 className="text-xl font-bold text-primary-dark mb-2">Perfil sin empresa</h2>
        <p className="text-text-secondary">
          Tu usuario no tiene una empresa asignada. Un administrador debe asignarte a una tienda.
        </p>
      </Card>
    );
  }

  if (l1 || l2 || l3) return <LoadingSpinner message="Cargando estadísticas..." />;

  const activeUsers = (users ?? []).filter((u: any) => u.is_active !== false).length;
  const monthlyPayments = (payments ?? []).reduce((sum: number, p: any) => sum + (p.amount ?? 0), 0);
  const lowStock = (products ?? []).filter((p: any) => p.stock < 10).length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <StatCard title="Usuarios activos" value={activeUsers} subtitle={`${(users ?? []).length} totales`} icon={Users} color="primary" />
      <StatCard title="Pagos en el mes" value={`$${monthlyPayments.toLocaleString()}`} subtitle={`${(payments ?? []).length} transacciones`} icon={DollarSign} color="yellow" />
      <StatCard title="Stock crítico" value={lowStock} subtitle="Productos con pocas unidades" icon={AlertCircle} color="primary" />
      <StatCard title="Productos activos" value={(products ?? []).filter((p: any) => p.is_active !== false).length} subtitle="Catálogo de la tienda" icon={Package} color="primary" />
    </div>
  );
};
