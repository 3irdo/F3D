import React, { useEffect, useState } from 'react';
import { AppProviders } from '../components/providers/AppProviders';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import RoleRoute from '../components/auth/RoleRoute';
import { Sidebar } from '../components/navigation/Sidebar';
import { Navbar } from '../components/navigation/Navbar';

interface ReactDashboardLayoutProps {
  children: React.ReactNode;
  currentPath?: string;
  className?: string;
  allowedRoles?: string[];
}

export const ReactDashboardLayout: React.FC<ReactDashboardLayoutProps> = ({ children, currentPath, className = "max-w-7xl mx-auto", allowedRoles }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const inner = allowedRoles ? (
    <RoleRoute allowedRoles={allowedRoles}>
      {children}
    </RoleRoute>
  ) : <>{children}</>;

  return (
    <AppProviders>
      <ProtectedRoute>
        <div className="flex h-screen overflow-hidden bg-canvas">
          <Sidebar
            currentPath={currentPath}
            mobileOpen={mobileOpen}
            onClose={() => setMobileOpen(false)}
          />

          <div className="flex-1 flex flex-col overflow-hidden relative">
            <header className="z-10 relative bg-surface">
              <Navbar
                isLanding={false}
                title="Fraktal 3D"
                onMenuClick={() => setMobileOpen(true)}
                mobileNavOpen={mobileOpen}
                showBrand={false}
              />
            </header>

            <main className="flex-1 overflow-x-hidden overflow-y-auto bg-canvas p-4 sm:p-6 lg:p-8">
              <div className={className}>
                {inner}
              </div>
            </main>
          </div>
        </div>
      </ProtectedRoute>
    </AppProviders>
  );
};
