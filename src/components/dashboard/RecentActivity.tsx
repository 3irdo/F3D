import React from 'react';
import { Card } from '../ui/Card';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useData } from '../../hooks/useData';
import { getPayments } from '../../lib/api/payments';

export const RecentActivity: React.FC = () => {
  const { profile, hasRole } = useAuth();
  const clientId = profile?.client_id;
  const isF3D = hasRole(ROLE_NAMES.F3D);

  const { data: payments, isLoading } = useData(
    () => clientId ? getPayments(clientId) : Promise.resolve([]),
    [clientId]
  );

  if (isF3D) {
    return (
      <Card>
        <h2 className="text-2xl font-bold text-primary-dark mb-2">Actividad de plataforma</h2>
        <p className="text-text-secondary text-sm">
          El panel F3D global está listo. La actividad consolidada por tenant se añadirá en la siguiente fase.
        </p>
      </Card>
    );
  }

  if (!clientId) {
    return (
      <Card>
        <h2 className="text-2xl font-bold text-primary-dark mb-2">Actividad reciente</h2>
        <p className="text-text-secondary text-sm">Sin empresa asignada.</p>
      </Card>
    );
  }

  if (isLoading) return <LoadingSpinner message="Cargando actividad..." />;

  const recent = (payments ?? []).slice(0, 5);

  return (
    <Card>
      <h2 className="text-2xl font-bold text-primary-dark mb-6">Actividad reciente</h2>
      {recent.length === 0 ? (
        <p className="text-text-secondary text-sm py-4">No hay actividad reciente.</p>
      ) : (
        <div className="space-y-4">
          {recent.map((payment: any) => (
            <div key={payment.id_payment} className="bg-secondary bg-opacity-20 p-4 rounded-lg">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-primary-dark">
                    {payment.concept ?? 'Pago registrado'}
                  </p>
                  <p className="text-text-secondary text-sm">
                    ${payment.amount?.toLocaleString()} — {payment.payment_method}
                  </p>
                </div>
                <span className="text-xs text-text-secondary">
                  {payment.created_at
                    ? new Date(payment.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
                    : ''}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
