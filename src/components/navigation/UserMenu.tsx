import React, { useState, useRef, useEffect } from 'react'
import { LogOut, Settings, UserCircle, CreditCard, ClipboardList } from 'lucide-react'
import { withBase } from '../../lib/withBase'
import { useAuth, ROLE_NAMES } from '../../context/AuthContext'
import { ROLE_LABELS } from '../../lib/labels'

export const UserMenu: React.FC = () => {
  const { profile, role, logout } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (!profile) return null

  const fullName = `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim()
  const roleName = role ?? ''
  const firstNameLetter = (profile.first_name ?? '?').charAt(0).toUpperCase()
  const isAdmin = roleName === ROLE_NAMES.ADMIN || roleName === ROLE_NAMES.F3D

  const actions = [
    { icon: ClipboardList, label: 'Pedidos', path: '/orders' },
    { icon: CreditCard, label: 'Pagos', path: '/payments' },
    { icon: UserCircle, label: 'Perfil', path: '/profile' },
    ...(isAdmin ? [{ icon: Settings, label: 'Administración', path: '/admin' }] : []),
  ]

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Abrir menú de usuario"
        aria-haspopup="true"
        aria-expanded={isOpen}
        className="p-1 hover:bg-primary rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow"
      >
        {profile.image_url ? (
          <img
            src={profile.image_url}
            alt={fullName}
            className="w-8 h-8 rounded-full object-cover border-2 border-accent-yellow"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-primary border-2 border-accent-yellow flex items-center justify-center text-white text-sm font-bold">
            {firstNameLetter}
          </div>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-3">
              {profile.image_url ? (
                <img
                  src={profile.image_url}
                  alt={fullName}
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white text-lg font-bold">
                  {firstNameLetter}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-primary-dark truncate">
                  {fullName}
                </p>
                <p className="text-xs text-text-secondary">{ROLE_LABELS[roleName] ?? roleName}</p>
              </div>
            </div>
          </div>

          <div className="px-2 py-2 border-b border-gray-100">
            <p className="px-2 text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              Accesos rápidos
            </p>
            {actions.map((action) => {
              const Icon = action.icon
              return (
                <a
                  key={action.path}
                  href={withBase(action.path)}
                  className="flex items-center gap-2 px-2 py-1.5 text-sm text-text-primary hover:bg-gray-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  onClick={() => setIsOpen(false)}
                >
                  <Icon size={16} className="text-text-secondary" aria-hidden="true" />
                  {action.label}
                </a>
              )
            })}
          </div>

          <div className="px-2 py-1">
            <button
              type="button"
              onClick={async () => {
                setIsOpen(false)
                await logout()
              }}
              className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <LogOut size={16} aria-hidden="true" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
