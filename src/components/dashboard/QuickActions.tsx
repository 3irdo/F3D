import React from 'react';
import { ShoppingBag, ClipboardList, DollarSign, UserCircle, Settings, ArrowRight } from 'lucide-react';
import { withBase } from '../../lib/withBase';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';

export const QuickActions: React.FC = () => {
  const { hasRole } = useAuth();
  const isManager = hasRole(ROLE_NAMES.MANAGER);
  const isAdmin = hasRole(ROLE_NAMES.ADMIN) || hasRole(ROLE_NAMES.F3D);

  const actions = isManager
    ? [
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
          href: withBase('/admin'),
          label: 'Administración',
          description: 'Catálogo, categorías y usuarios',
          icon: Settings,
        },
      ]
    : [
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
    <section>
      <h2 className="text-lg font-semibold text-ink">Accesos rápidos</h2>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <a
              key={action.href}
              href={action.href}
              className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:bg-muted"
            >
              <Icon size={18} className="mt-0.5 flex-shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">{action.label}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">{action.description}</span>
              </span>
              <ArrowRight size={16} className="mt-0.5 flex-shrink-0 text-ink-muted" aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </section>
  );
};
