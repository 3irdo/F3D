// src/hooks/useTenantScope.ts
// Resuelve el tenant activo para cada sección.
// - F3D (rol de plataforma): carga los tenants activos y permite elegir uno.
//   La elección se persiste por usuario en localStorage (f3d:tenant:<userId>).
// - ADMIN/CUSTOMER: el tenant es siempre el de su perfil.

import { useCallback, useEffect, useState } from 'react'
import { useAuth, ROLE_NAMES } from '../context/AuthContext'
import { getClients } from '../lib/api/clients'

export interface TenantOption {
  id_client: string
  name: string
  slug?: string
}

const LEGACY_STORAGE_KEY = 'f3d:tenant'

export interface TenantScope {
  isF3D: boolean
  clientId: string | null
  clients: TenantOption[]
  setClientId: (id: string) => void
  loading: boolean
  error: string | null
}

export function useTenantScope(): TenantScope {
  const { profile, user, hasRole, isLoading: authLoading } = useAuth()
  const isF3D = hasRole(ROLE_NAMES.F3D)
  const userId = profile?.id ?? user?.id ?? null
  const storageKey = userId ? `${LEGACY_STORAGE_KEY}:${userId}` : LEGACY_STORAGE_KEY

  const [clients, setClients] = useState<TenantOption[]>([])
  const [clientId, setClientIdState] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const setClientId = useCallback((id: string) => {
    setClientIdState(id)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, id)
      window.dispatchEvent(new CustomEvent('f3d:tenant-changed', { detail: id }))
    }
  }, [storageKey])

  // Mantiene sincronizadas las secciones que comparten página (p. ej. Admin).
  useEffect(() => {
    if (typeof window === 'undefined' || !isF3D) return
    function handleTenantChange(event: Event) {
      const id = (event as CustomEvent<string>).detail
      if (typeof id === 'string' && id) setClientIdState(id)
    }
    window.addEventListener('f3d:tenant-changed', handleTenantChange)
    return () => window.removeEventListener('f3d:tenant-changed', handleTenantChange)
  }, [isF3D])

  useEffect(() => {
    if (authLoading) return

    if (!isF3D) {
      setClients([])
      setClientIdState(profile?.client_id ?? null)
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    getClients({ includeInactive: false })
      .then((data) => {
        if (cancelled) return
        const options = (data ?? []).map((client: any) => ({
          id_client: client.id_client,
          name: client.name,
          slug: client.slug,
        }))
        setClients(options)

        const stored = typeof window !== 'undefined'
          ? window.localStorage.getItem(storageKey)
          : null
        const legacy = typeof window !== 'undefined'
          ? window.localStorage.getItem(LEGACY_STORAGE_KEY)
          : null
        // Compatibilidad: lee la clave antigua si aún no existe la del usuario.
        const candidate = stored ?? legacy
        const storedIsValid = Boolean(candidate && options.some((c) => c.id_client === candidate))
        const next = storedIsValid ? candidate : options[0]?.id_client ?? null

        setClientIdState(next ?? null)
        if (next && typeof window !== 'undefined') {
          window.localStorage.setItem(storageKey, next)
        }
      })
      .catch((err: any) => {
        if (cancelled) return
        console.error(err)
        setError(err?.message ?? 'No se pudieron cargar las empresas')
        setClients([])
        setClientIdState(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
    // `hasRole` no es estable; se recalcula con el perfil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isF3D, profile?.id, profile?.client_id, storageKey])

  return { isF3D, clientId, clients, setClientId, loading, error }
}
