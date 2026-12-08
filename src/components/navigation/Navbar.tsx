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
}

export const Navbar: React.FC<NavbarProps> = ({ isLanding = true, onCartClick, totalCartItems = 0 }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const isLoggedIn = !!user;

  const links = [
    { href: withBase('store'), label: 'Tienda' },
    { href: withBase('#nosotros'), label: 'Plataforma' },
    { href: withBase('#contacto'), label: 'Contacto' },
  ];

  if (isLanding) {
    return (
      <nav className="bg-primary-dark/95 backdrop-blur border-b border-white/10 text-white fixed w-full z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <a href={withBase('')} aria-label="Fraktal 3D — inicio">
              <BrandLogo variant="dark" size="sm" />
            </a>

            <div className="hidden md:block">
              <div className="ml-10 flex items-center space-x-8">
                {links.map((link) => (
                  <a key={link.href} href={link.href} className="text-sm font-medium text-blue-100 hover:text-accent-yellow transition-colors">
                    {link.label}
                  </a>
                ))}
                {isLoggedIn ? (
                  <div className="flex items-center space-x-2">
                    <NotificationPanel />
                    <UserMenu />
                  </div>
                ) : (
                  <a href={withBase('login')} className="bg-accent-yellow hover:bg-secondary-light text-primary-dark px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors">
                    Iniciar sesión
                  </a>
                )}
              </div>
            </div>

            <div className="md:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-white p-2"
                aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden bg-primary-dark border-t border-white/10 z-50 relative">
            <div className="px-4 pt-2 pb-4 space-y-1">
              {links.map((link) => (
                <a key={link.href} href={link.href} className="block px-3 py-2.5 rounded-md text-sm hover:bg-primary/30 hover:text-accent-yellow">
                  {link.label}
                </a>
              ))}
              {isLoggedIn ? (
                <div className="flex items-center space-x-2 px-3 py-2">
                  <NotificationPanel />
                  <UserMenu />
                </div>
              ) : (
                <a href={withBase('login')} className="block px-3 py-2.5 bg-accent-yellow text-primary-dark font-semibold rounded-md">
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
    <nav className="bg-primary-dark text-white shadow-lg border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <a href={withBase('/')} aria-label="Fraktal 3D — inicio">
            <BrandLogo variant="dark" size="sm" />
          </a>

          <div className="flex items-center space-x-4">
            {onCartClick && (
              <button
                type="button"
                onClick={onCartClick}
                className="p-2 hover:bg-primary/40 rounded-lg transition-colors relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow"
                aria-label={`Abrir carrito${totalCartItems > 0 ? `, ${totalCartItems} artículos` : ''}`}
              >
                <ShoppingCart size={20} />
                {totalCartItems > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent-yellow text-primary-dark text-xs font-bold rounded-full flex items-center justify-center">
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
                className="bg-accent-yellow hover:bg-secondary-light text-primary-dark px-4 py-2 rounded-lg font-semibold text-sm transition-colors"
              >
                Iniciar sesión
              </a>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
