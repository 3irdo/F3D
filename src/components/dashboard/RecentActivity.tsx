import React from 'react';
import { ArrowRight } from 'lucide-react';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { StatusBadge } from '../ui/StatusBadge';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import { getRecentOrders } from '../../lib/api/platform';
import { getOrders } from '../../lib/api/orders';
import { withBase } from '../../lib/withBase';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  formatDate,
  formatMoney,
} from '../../lib/labels';

export const RecentActivity: React.FC = () => {
  const { profile, hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);
  const isCustomer = hasRole(ROLE_NAMES.CUSTOMER);
  const scope = useTenantScope();

  const { data: orders, isLoading, error, reload } = useData<any[]>(
    async () => {
      if (!profile || (!isCustomer && scope.loading)) return [];
      if (isF3D) {
        const recent = await getRecentOrders(5);
        return recent ?? [];
      }
      if (isCustomer) {
        const customerOrders = await getOrders(null);
        return (customerOrders ?? []).slice(0, 5);
      }
      if (!scope.clientId) return [];
      const tenantOrders = await getOrders(scope.clientId);
      return (tenantOrders ?? []).slice(0, 5);
    },
    [profile?.id, isF3D, isCustomer, scope.clientId, scope.loading]
  );

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />;
  if ((!isCustomer && scope.loading) || isLoading) return <LoadingSpinner message="Cargando actividad..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  if (!isF3D && !isCustomer && !scope.clientId) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <div className="border-b border-line p-5">
          <h2 className="text-lg font-semibold text-ink">Actividad reciente</h2>
        </div>
        <div className="p-5">
          <p className="text-sm text-ink-muted">Sin empresa asignada.</p>
        </div>
      </div>
    );
  }

  const list = orders ?? [];

  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line p-5">
        <h2 className="text-lg font-semibold text-ink">
          {isF3D ? 'Pedidos recientes de la plataforma' : 'Actividad reciente'}
        </h2>
        <a
          href={withBase('/orders')}
          className="inline-flex items-center gap-1 text-sm font-medium text-brand-strong hover:underline"
        >
          Ver pedidos
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>

      {list.length === 0 ? (
        <div className="p-5">
          <p className="text-sm font-medium text-ink">Sin pedidos recientes</p>
          <p className="mt-1 text-sm text-ink-muted">
            Cuando se registren pedidos aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {list.map((order: any) => {
            const customer = order.profiles;
            const customerName = customer
              ? `${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim() || customer.email
              : order.guest_name ?? 'Invitado';

            return (
              <div
                key={order.id_order}
                className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {order.order_number}
                    {(isF3D || isCustomer) && order.clients?.name
                      ? ` · ${order.clients.name}`
                      : ''}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {customerName} · {formatDate(order.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3 sm:flex-shrink-0">
                  <StatusBadge tone={ORDER_STATUS_TONES[order.status] ?? 'neutral'}>
                    {ORDER_STATUS_LABELS[order.status] ?? order.status}
                  </StatusBadge>
                  <span className="min-w-[5rem] text-right text-sm font-medium tabular-nums text-ink">
                    {formatMoney(order.total)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
