import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  CreditCard,
  FileText,
  ShoppingBag,
  User,
  Settings,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  X
} from 'lucide-react';
import { withBase } from '@/lib/withBase';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';
import { ROLE_LABELS } from '../../lib/labels';

interface SidebarProps {
  currentPath?: string;
  mobileOpen?: boolean;
  onClose?: () => void;
}

type MenuItem = {
  icon: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean }>;
  label: string;
  path: string;
  roles: string[];
};

type MenuGroup = {
  id: string;
  title: string;
  items: MenuItem[];
};

export const Sidebar: React.FC<SidebarProps> = ({ currentPath = '/dashboard', mobileOpen = false, onClose }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const mobilePanelRef = useRef<HTMLElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!mobileOpen) return;

    const panel = mobilePanelRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const getFocusable = () => {
      if (!panel) return [] as HTMLElement[];
      return Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    };

    const focusFrame = requestAnimationFrame(() => {
      (mobileCloseRef.current ?? getFocusable()[0] ?? panel)?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        panel?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || active === panel || !panel?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || active === panel || !panel?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [mobileOpen]);

  const { profile, role: roleName, hasRole } = useAuth();
  const fullName = profile ? `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim() : ''
  const firstNameLetter = profile ? (profile.first_name ?? '?').charAt(0).toUpperCase() : '?'
  const activePath = withBase(currentPath)

  const groups: MenuGroup[] = [
    {
      id: 'operacion',
      title: 'Operación',
      items: [
        { icon: LayoutDashboard, label: 'Dashboard', path: withBase('/dashboard'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER] },
        { icon: ClipboardList, label: 'Pedidos', path: withBase('/orders'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER] },
        { icon: CreditCard, label: 'Pagos', path: withBase('/payments'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.CUSTOMER] }
      ]
    },
    {
      id: 'catalogo',
      title: 'Catálogo',
      items: [
        { icon: ShoppingBag, label: 'Tienda', path: withBase('/store'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER] },
        { icon: FileText, label: 'Documentos', path: withBase('/documents'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER] }
      ]
    },
    {
      id: 'cuenta',
      title: 'Cuenta',
      items: [
        { icon: User, label: 'Perfil', path: withBase('/profile'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER, ROLE_NAMES.CUSTOMER] },
        { icon: Settings, label: 'Administración', path: withBase('/admin'), roles: [ROLE_NAMES.F3D, ROLE_NAMES.ADMIN, ROLE_NAMES.MANAGER] }
      ]
    }
  ];

  const visibleGroups = groups
    .map(group => ({ ...group, items: group.items.filter(item => hasRole(...item.roles)) }))
    .filter(group => group.items.length > 0);

  const renderProfile = (collapsed: boolean) => (
    <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
      {profile?.image_url ? (
        <img
          src={profile.image_url}
          alt={fullName}
          className="w-10 h-10 rounded-full object-cover ring-2 ring-white/20"
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-white/10 ring-2 ring-white/20 flex items-center justify-center text-white text-sm font-semibold shrink-0">
          {firstNameLetter}
        </div>
      )}
      {!collapsed && (
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">{fullName}</p>
          <p className="text-xs text-white/60 truncate">{ROLE_LABELS[roleName ?? ''] ?? roleName}</p>
        </div>
      )}
    </div>
  );

  const renderNav = (collapsed: boolean, closesOnNavigate: boolean) => (
    <nav aria-label="Navegación principal" className="flex flex-col gap-5">
      {visibleGroups.map((group) => (
        <div key={group.id}>
          {!collapsed && (
            <p className="px-3 mb-1.5 text-[11px] uppercase tracking-[0.14em] text-white/60">
              {group.title}
            </p>
          )}
          <div className="flex flex-col gap-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activePath === item.path;

              return (
                <a
                  key={item.path}
                  href={item.path}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={closesOnNavigate ? onClose : undefined}
                  title={collapsed ? item.label : undefined}
                  className={`relative flex items-center ${collapsed ? 'justify-center' : 'gap-3'} rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action ${
                    isActive
                      ? 'bg-white/10 text-white'
                      : 'text-white/70 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-full bg-action"
                    />
                  )}
                  <Icon size={18} className="shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </a>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <aside
        className={`hidden md:flex h-full flex-col overflow-y-auto bg-ink text-white border-r border-white/10 transition-all duration-300 ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex items-center justify-between gap-2 h-16 px-4 border-b border-white/10 shrink-0">
          <a href={withBase('/dashboard')} className="flex items-center min-w-0" aria-label="Fraktal 3D — dashboard">
            <BrandLogo variant="dark" size={isCollapsed ? 'sm' : 'md'} showText={!isCollapsed} />
          </a>
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
            aria-expanded={!isCollapsed}
            className="p-1.5 rounded-lg text-white/60 hover:bg-white/5 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <div className={`py-4 border-b border-white/10 ${isCollapsed ? 'px-3' : 'px-4'}`}>
          {renderProfile(isCollapsed)}
        </div>

        <div className="flex-1 px-3 py-5">
          {renderNav(isCollapsed, false)}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-ink/50"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside
            ref={mobilePanelRef}
            id="dashboard-mobile-nav"
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Navegación principal"
            className="relative z-10 flex h-full w-72 max-w-[80vw] flex-col overflow-y-auto bg-ink text-white focus:outline-none"
          >
            <div className="flex items-center justify-between h-16 px-4 border-b border-white/10 shrink-0">
              <BrandLogo variant="dark" size="sm" />
              <button
                ref={mobileCloseRef}
                type="button"
                onClick={onClose}
                aria-label="Cerrar menú"
                className="p-1.5 rounded-lg text-white/60 hover:bg-white/5 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="px-4 py-4 border-b border-white/10">
              {renderProfile(false)}
            </div>

            <div className="flex-1 px-3 py-5">
              {renderNav(false, true)}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
