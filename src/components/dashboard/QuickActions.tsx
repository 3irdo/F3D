import React from 'react';
import { ShoppingBag, ClipboardList, DollarSign, UserCircle, Settings, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { withBase } from '../../lib/withBase';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';

export const QuickActions: React.FC = () => {
  const { hasRole } = useAuth();
  const isAdmin = hasRole(ROLE_NAMES.ADMIN) || hasRole(ROLE_NAMES.F3D);

  const actions = [
    {
      href: withBase('/store'),
      label: 'Tienda',
      description: 'Explorar el catálogo',
      icon: ShoppingBag,
    },
    {
      href: withBase('/orders'),
      label: 'Pedidos',
      description: 'Revisar y actualizar pedidos',
      icon: ClipboardList,
    },
    {
      href: withBase('/payments'),
      label: 'Pagos',
      description: 'Historial de transacciones',
      icon: DollarSign,
    },
    ...(isAdmin
      ? [
          {
            href: withBase('/admin'),
            label: 'Administración',
            description: 'Catálogo, usuarios y empresas',
            icon: Settings,
          },
        ]
      : []),
    {
      href: withBase('/profile'),
      label: 'Perfil',
      description: 'Datos de tu cuenta',
      icon: UserCircle,
    },
  ];

  return (
    <Card className="mb-8">
      <h2 className="text-2xl font-bold text-primary-dark mb-6">Accesos rápidos</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <a
              key={action.href}
              href={action.href}
              className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:border-primary hover:shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="p-2.5 rounded-lg bg-primary/10 text-primary">
                <Icon size={22} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-primary-dark">{action.label}</span>
                <span className="block text-sm text-text-secondary">{action.description}</span>
              </span>
              <ArrowRight size={18} className="text-text-secondary shrink-0" aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </Card>
  );
};
