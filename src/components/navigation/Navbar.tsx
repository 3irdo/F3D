import React, { useState } from 'react';
import { Menu, X, ShoppingCart } from 'lucide-react';
import { withBase } from '../../lib/withBase';
import { UserMenu } from './UserMenu';
import { NotificationPanel } from './NotificationPanel';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';

interface NavbarProps {
  isLanding?: boolean;
  onCartClick?: () => void;
  totalCartItems?: number;
  title?: string;
  subtitle?: string;
  onMenuClick?: () => void;
  mobileNavOpen?: boolean;
  showBrand?: boolean;
  showNavLinks?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  isLanding = true,
  onCartClick,
  totalCartItems = 0,
  title,
  subtitle,
  onMenuClick,
  mobileNavOpen,
  showBrand = true,
  showNavLinks = false,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const isLoggedIn = !!user;

  const links = [
    { href: withBase('store'), label: 'Tienda' },
    { href: withBase('configurador'), label: 'Configurador' },
    { href: withBase('seguimiento'), label: 'Seguir pedido' },
    { href: withBase('#nosotros'), label: 'Plataforma' },
    { href: withBase('#contacto'), label: 'Contacto' },
  ];

  // En la tienda no existe la sección #nosotros; el resto de enlaces sí aplica.
  const storeLinks = links.filter((link) => !link.href.includes('#nosotros'));

  if (isLanding) {
    return (
      <nav className="bg-ink/95 border-b border-white/10 text-white fixed w-full z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {showBrand ? (
              <a href={withBase('')} aria-label="Fraktal 3D — inicio">
                <BrandLogo variant="dark" size="sm" />
              </a>
            ) : (
              <div className="min-w-0">
                {title && <p className="text-sm font-semibold text-white truncate">{title}</p>}
                {subtitle && <p className="text-xs text-white/60 truncate">{subtitle}</p>}
              </div>
            )}

            <div className="hidden lg:block">
              <div className="ml-10 flex items-center space-x-8">
                {links.map((link) => (
                  <a key={link.href} href={link.href} className="text-sm font-medium text-white/70 hover:text-white transition-colors">
                    {link.label}
                  </a>
                ))}
                {isLoggedIn ? (
                  <div className="flex items-center space-x-2">
                    <NotificationPanel />
                    <UserMenu />
                  </div>
                ) : (
                  <a href={withBase('login')} className="inline-flex items-center bg-action hover:bg-action-hover text-ink hover:text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors">
                    Iniciar sesión
                  </a>
                )}
              </div>
            </div>

            <div className="lg:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-white p-2 rounded-lg hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="lg:hidden bg-ink border-t border-white/10 z-50 relative">
            <div className="px-4 pt-2 pb-4 space-y-1">
              {links.map((link) => (
                <a key={link.href} href={link.href} className="block px-3 py-2.5 rounded-md text-sm text-white/70 hover:bg-white/10 hover:text-white">
                  {link.label}
                </a>
              ))}
              {isLoggedIn ? (
                <div className="flex items-center space-x-2 px-3 py-2">
                  <NotificationPanel />
                  <UserMenu />
                </div>
              ) : (
                <a href={withBase('login')} className="block px-3 py-2.5 bg-action hover:bg-action-hover text-ink hover:text-white font-semibold rounded-md">
                  Iniciar sesión
                </a>
              )}
            </div>
          </div>
        )}
      </nav>
    );
  }

  return (
    <nav className="bg-surface text-ink border-b border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onMenuClick && (
              <button
                type="button"
                onClick={onMenuClick}
                className="md:hidden -ml-2 p-2 rounded-lg hover:bg-ink/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                aria-label="Abrir navegación"
                aria-expanded={mobileNavOpen}
                aria-controls="dashboard-mobile-nav"
              >
                <Menu size={20} aria-hidden="true" />
              </button>
            )}

            {showBrand && (
              <a href={withBase('/')} aria-label="Fraktal 3D — inicio" className="shrink-0">
                <BrandLogo variant="light" size="sm" />
              </a>
            )}

            {title && (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate">{title}</p>
                {subtitle && <p className="text-xs text-ink-muted truncate">{subtitle}</p>}
              </div>
            )}
          </div>

          {showNavLinks && (
            <nav
              aria-label="Navegación principal"
              className="hidden lg:flex items-center gap-6 text-sm"
            >
              {storeLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-ink-muted hover:text-ink transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          )}

          <div className="flex items-center space-x-4">
            {showNavLinks && (
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-ink/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={isMobileMenuOpen}
                aria-controls="store-mobile-nav"
              >
                {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            )}
            {onCartClick && (
              <button
                type="button"
                onClick={onCartClick}
                className="p-2 rounded-lg hover:bg-ink/10 transition-colors relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                aria-label={`Abrir carrito${totalCartItems > 0 ? `, ${totalCartItems} artículos` : ''}`}
              >
                <ShoppingCart size={20} />
                {totalCartItems > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-action text-ink text-xs font-semibold rounded-full flex items-center justify-center">
                    {totalCartItems > 9 ? '9+' : totalCartItems}
                  </span>
                )}
              </button>
            )}

            {isLoggedIn ? (
              <>
                <NotificationPanel />
                <UserMenu />
              </>
            ) : (
              <a
                href={withBase('/login')}
                className="inline-flex items-center h-10 px-4 rounded-lg bg-action hover:bg-action-hover text-ink hover:text-white font-semibold text-sm transition-colors"
              >
                Iniciar sesión
              </a>
            )}
          </div>
        </div>

        {showNavLinks && isMobileMenuOpen && (
          <div id="store-mobile-nav" className="lg:hidden border-t border-line bg-surface">
            <nav aria-label="Navegación principal móvil" className="px-4 py-3 space-y-1">
              {storeLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm text-ink-muted hover:bg-ink/5 hover:text-ink transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
        )}
      </div>
    </nav>
  );
};
