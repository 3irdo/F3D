import React, { createContext, useContext, useState, useEffect } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { withBase } from '../lib/withBase'

export interface Profile {
  id: string
  client_id: string | null
  id_role: string
  first_name: string
  last_name: string
  email?: string
  phone?: string
  image_url?: string
  is_active?: boolean
  address?: string
  city?: string
  department?: string
  country?: string
  document_type?: string
  document_number?: string
  roles?: { name: string } | null
}

export const ROLE_NAMES = {
  F3D: 'F3D',
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  CUSTOMER: 'CUSTOMER',
} as const

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  isAuthenticated: boolean
  isLoading: boolean
  role: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
  hasRole: (...roles: string[]) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

let cachedSession: Session | null = null
let cachedUser: User | null = null
let cachedProfile: Profile | null = null

function clearModuleCaches() {
  cachedSession = null
  cachedUser = null
  cachedProfile = null
}

function clearStoredSessionData() {
  if (typeof window === 'undefined') return
  try {
    const keys = Object.keys(window.localStorage)
    for (const key of keys) {
      if (
        key === 'cart' ||
        key === 'f3d:tenant' ||
        key.startsWith('cart:') ||
        key.startsWith('f3d:tenant:')
      ) {
        window.localStorage.removeItem(key)
      }
    }
  } catch (err) {
    console.error('No se pudo limpiar el almacenamiento local:', err)
  }
}

function redirectToLogin(inactive = false) {
  if (typeof window === 'undefined') return
  window.location.href = `${withBase('login')}${inactive ? '?inactive=1' : ''}`
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Si hay sesión cacheada pero aún no hay perfil, seguimos cargando: evita
  // renderizar el dashboard sin rol/tenant y los spinners infinitos.
  const [user, setUser] = useState<User | null>(cachedUser)
  const [session, setSession] = useState<Session | null>(cachedSession)
  const [profile, setProfile] = useState<Profile | null>(cachedProfile)
  const [isLoading, setIsLoading] = useState(!cachedSession || !cachedProfile)

  useEffect(() => {
    cachedSession = session
    cachedUser = user
    cachedProfile = profile
  }, [session, user, profile])

  const resetAuthState = () => {
    clearModuleCaches()
    setSession(null)
    setUser(null)
    setProfile(null)
  }

  const loadProfile = async (userId: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*, roles(name)')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      // Error de red/servidor: no se interpreta como perfil inexistente.
      console.error('Database error fetching profile:', error)
      throw error
    }

    if (!data) {
      console.warn(`No profile found for user ${userId}.`)
      return null
    }

    return data as unknown as Profile
  }

  const handleUnavailableProfile = async (redirect: boolean) => {
    const { error } = await supabase.auth.signOut()
    if (error) console.error('Error signing out unavailable profile:', error)
    clearStoredSessionData()
    resetAuthState()
    if (redirect) redirectToLogin(true)
  }

  const applyProfile = async (userId: string, redirectOnInactive: boolean) => {
    const data = await loadProfile(userId)

    if (!data || data.is_active === false) {
      await handleUnavailableProfile(redirectOnInactive)
      return null
    }

    setProfile(data)
    cachedProfile = data
    return data
  }

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      const currentUser = data.session?.user ?? null
      setSession(data.session)
      setUser(currentUser)

      if (!currentUser) {
        setProfile(null)
        setIsLoading(false)
        return
      }

      try {
        await applyProfile(currentUser.id, true)
      } catch (err) {
        // Error transitorio: se conserva la sesión; solo se cierra si el
        // perfil ausente/inactivo se confirma.
        console.error('Error fetching profile:', err)
      } finally {
        if (active) setIsLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return

      const currentUser = session?.user ?? null
      setSession(session)
      setUser(currentUser)

      if (!currentUser) {
        setProfile(null)
        setIsLoading(false)
        return
      }

      const path = typeof window !== 'undefined' ? window.location.pathname : ''
      const isAuthPage = /\/login\/?$/.test(path) || /\/register\/?$/.test(path)

      applyProfile(currentUser.id, !isAuthPage).catch((err) => {
        console.error('Error fetching profile:', err)
      })
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      console.error(error)
      throw error
    }

    if (!data.user) {
      throw new Error('No se pudo iniciar sesión')
    }

    setSession(data.session)
    setUser(data.user)

    let loadedProfile: Profile | null
    try {
      loadedProfile = await loadProfile(data.user.id)
    } catch (err) {
      // Error de red: no se cierra la sesión por un fallo transitorio.
      console.error('Error fetching profile:', err)
      throw err
    }

    if (!loadedProfile || loadedProfile.is_active === false) {
      await handleUnavailableProfile(false)
      throw new Error('Tu cuenta está desactivada. Contacta al administrador.')
    }

    setProfile(loadedProfile)
    cachedProfile = loadedProfile
  }

  const logout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) console.error('Error signing out:', error)

    clearStoredSessionData()
    resetAuthState()
    redirectToLogin(false)
  }

  const refreshProfile = async () => {
    const currentUser = user ?? cachedUser
    if (!currentUser) return
    await applyProfile(currentUser.id, true)
  }

  const role = profile?.roles?.name ?? null

  const hasRole = (...roles: string[]) => {
    if (!role) return false
    return roles.includes(role)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isAuthenticated: !!user,
        isLoading,
        role,
        login,
        logout,
        refreshProfile,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
