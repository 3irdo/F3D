import React, { useState } from 'react';
import {
  LayoutDashboard,
  CreditCard,
  FileText,
  ShoppingBag,
  User,
  Settings,
  ChevronLeft,
  ChevronRight,
  ClipboardList
} from 'lucide-react';
import { withBase } from '@/lib/withBase';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';
import { ROLE_LABELS } from '../../lib/labels';

interface SidebarProps {
  currentPath?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPath = '/dashboard' }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { profile, role: roleName, hasRole } = useAuth();
  const fullName = profile ? `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim() : ''
  const firstNameLetter = profile ? (profile.first_name ?? '?').charAt(0).toUpperCase() : '?'
  const activePath = withBase(currentPath)

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: withBase('/dashboard'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.CUSTOMER] },
    { icon: ClipboardList, label: 'Pedidos', path: withBase('/orders'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.CUSTOMER] },
    { icon: CreditCard, label: 'Pagos', path: withBase('/payments'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.CUSTOMER] },
    { icon: FileText, label: 'Documentos', path: withBase('/documents'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.CUSTOMER] },
    { icon: ShoppingBag, label: 'Tienda', path: withBase('/store'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.CUSTOMER] },
    { icon: User, label: 'Perfil', path: withBase('/profile'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.CUSTOMER] },
    { icon: Settings, label: 'Administración', path: withBase('/admin'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN] }
  ];

  const visibleItems = menuItems.filter(item => hasRole(...item.roles));

  return (
    <aside
      className={`bg-primary-dark text-white transition-all duration-300 ${
        isCollapsed ? 'w-20' : 'w-64'
      } min-h-screen relative`}
    >
      <button
        type="button"
        onClick={() => setIsCollapsed(!isCollapsed)}
        aria-label={isCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
        aria-expanded={!isCollapsed}
        className="absolute -right-3 top-6 bg-primary text-white p-1 rounded-full shadow-lg hover:bg-primary-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow"
      >
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>

      <div className="p-6">
        <a href={withBase('/dashboard')} className="flex items-center mb-6" aria-label="Fraktal 3D — dashboard">
          <BrandLogo variant="dark" size={isCollapsed ? 'sm' : 'md'} showText={!isCollapsed} />
        </a>
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/10">
          {profile?.image_url ? (
            <img
              src={profile.image_url}
              alt={fullName}
              className="w-10 h-10 rounded-full object-cover border-2 border-accent-yellow"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-primary border-2 border-accent-yellow flex items-center justify-center text-white text-sm font-bold">
              {firstNameLetter}
            </div>
          )}
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{fullName}</p>
              <p className="text-xs text-text-secondary">{ROLE_LABELS[roleName ?? ''] ?? roleName}</p>
            </div>
          )}
        </div>

        <nav aria-label="Navegación principal">
          <div className="flex flex-col space-y-2">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePath === item.path;

              return (
                <a
                  key={item.path}
                  href={item.path}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center space-x-3 p-3 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow ${
                    isActive
                      ? 'bg-primary text-accent-yellow'
                      : 'hover:bg-primary hover:text-accent-yellow'
                  }`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon size={20} aria-hidden="true" />
                  {!isCollapsed && <span>{item.label}</span>}
                </a>
              );
            })}
          </div>
        </nav>
      </div>
    </aside>
  );
};
