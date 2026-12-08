import React from 'react';
import { AppProviders } from '../providers/AppProviders';
import { BrandLogo } from '../ui/BrandLogo';
import { UserMenu } from './UserMenu';
import { NotificationPanel } from './NotificationPanel';
import { useAuth } from '../../context/AuthContext';
import { withBase } from '../../lib/withBase';

const ConfiguratorNavInner: React.FC = () => {
  const { user, isLoading } = useAuth();
  const isLoggedIn = !!user;

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-ink/95 border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <a href={withBase('')} aria-label="Fraktal 3D — inicio" className="shrink-0">
            <BrandLogo variant="dark" size="sm" />
          </a>

          <nav className="hidden sm:flex items-center gap-6 text-sm" aria-label="Navegación del configurador">
            <a href={withBase('store')} className="text-white/70 hover:text-white transition-colors">
              Tienda
            </a>
            <a
              href={withBase('configurador')}
              aria-current="page"
              className="text-white font-medium"
            >
              Configurador
            </a>
            <a href={withBase('seguimiento')} className="text-white/70 hover:text-white transition-colors">
              Seguir pedido
            </a>

            {!isLoading && (
              isLoggedIn ? (
                <span className="flex items-center gap-2">
                  <NotificationPanel />
                  <UserMenu />
                </span>
              ) : (
                <a
                  href={withBase('login')}
                  className="inline-flex items-center bg-action hover:bg-action-hover text-ink hover:text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                >
                  Iniciar sesión
                </a>
              )
            )}
          </nav>

          <div className="sm:hidden flex items-center gap-3">
            {!isLoading && (
              isLoggedIn ? (
                <UserMenu />
              ) : (
                <a href={withBase('login')} className="text-sm text-white/70 hover:text-white transition-colors">
                  Ingresar
                </a>
              )
            )}
            <a
              href={withBase('store')}
              className="inline-flex items-center bg-action hover:bg-action-hover text-ink hover:text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
            >
              Tienda
            </a>
          </div>
        </div>
      </div>
    </header>
  );
};

/**
 * Navegación del configurador. Usa AuthProvider para mostrar el menú de
 * usuario (o el botón de login) según la sesión real.
 */
export const ConfiguratorNav: React.FC = () => (
  <AppProviders>
    <ConfiguratorNavInner />
  </AppProviders>
);
