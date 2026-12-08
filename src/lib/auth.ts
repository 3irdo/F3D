import { supabase } from './supabase'

export async function login(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    console.error(error)
    throw error
  }

  return data
}

export async function logout() {
  const { error } = await supabase.auth.signOut()

  if (error) {
    console.error(error)
    throw error
  }
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession()

  if (error) {
    console.error(error)
    throw error
  }

  return data.session
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()

  if (error) {
    console.error(error)
    throw error
  }

  return data.user
}

export async function register(userData: {
  email: string
  password: string
  fullName: string
  phone?: string
  address?: string
  city?: string
  department?: string
  country?: string
  documentType?: string
  documentNumber?: string
}) {
  const { data, error } = await supabase.auth.signUp({
    email: userData.email,
    password: userData.password,
    options: {
      data: {
        full_name: userData.fullName,
        phone: userData.phone,
        address: userData.address,
        city: userData.city,
        department: userData.department,
        country: userData.country,
        document_type: userData.documentType,
        document_number: userData.documentNumber,
      },
    },
  })

  if (error) {
    console.error('Signup error:', error)
    throw error
  }

  // El perfil y la notificación al ADMIN los crea el trigger handle_new_user.
  return data
}
