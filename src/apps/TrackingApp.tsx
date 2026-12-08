import React from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { OrderTracking } from '../components/tracking/OrderTracking';

export const TrackingApp: React.FC = () => {
  return (
    <main className="min-h-screen bg-canvas px-4 pb-16 pt-24 sm:px-6">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <PageHeader
          eyebrow="Seguimiento"
          title="Sigue tu pedido"
          description="Consulta el estado de tu compra con el número de pedido y el correo de la compra."
        />
        <OrderTracking />
      </div>
    </main>
  );
};
