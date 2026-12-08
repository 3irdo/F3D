import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import { getRecentOrders } from '../../lib/api/platform';
import { getOrders } from '../../lib/api/orders';
import { withBase } from '../../lib/withBase';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  formatDate,
  formatMoney,
} from '../../lib/labels';

export const RecentActivity: React.FC = () => {
  const { profile, hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);
  const scope = useTenantScope();

  const { data: orders, isLoading, error, reload } = useData<any[]>(
    async () => {
      if (!profile || scope.loading) return [];
      if (isF3D) {
        const recent = await getRecentOrders(5);
        return recent ?? [];
      }
      if (!scope.clientId) return [];
      const tenantOrders = await getOrders(scope.clientId);
      return (tenantOrders ?? []).slice(0, 5);
    },
    [profile?.id, isF3D, scope.clientId, scope.loading]
  );

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />;
  if (scope.loading || isLoading) return <LoadingSpinner message="Cargando actividad..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  if (!isF3D && !scope.clientId) {
    return (
      <Card>
        <h2 className="text-2xl font-bold text-primary-dark mb-2">Actividad reciente</h2>
        <p className="text-text-secondary text-sm">Sin empresa asignada.</p>
      </Card>
    );
  }

  const list = orders ?? [];

  return (
    <Card>
      <div className="flex items-center justify-between gap-3 mb-6">
        <h2 className="text-2xl font-bold text-primary-dark">
          {isF3D ? 'Pedidos recientes de la plataforma' : 'Actividad reciente'}
        </h2>
        <a
          href={withBase('/orders')}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark"
        >
          Ver pedidos
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>

      {list.length === 0 ? (
        <p className="text-text-secondary text-sm py-4">No hay pedidos recientes.</p>
      ) : (
        <div className="space-y-3">
          {list.map((order: any) => {
            const customer = order.profiles;
            const customerName = customer
              ? `${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim() || customer.email
              : '—';

            return (
              <div
                key={order.id_order}
                className="bg-secondary/20 p-4 rounded-lg border border-secondary/30"
              >
                <div className="flex flex-wrap justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-primary-dark">
                      {order.order_number}
                      {isF3D && order.clients?.name ? ` · ${order.clients.name}` : ''}
                    </p>
                    <p className="text-text-secondary text-sm">
                      {customerName} · {formatDate(order.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        ORDER_STATUS_STYLES[order.status] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {ORDER_STATUS_LABELS[order.status] ?? order.status}
                    </span>
                    <span className="font-semibold text-primary">{formatMoney(order.total)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
