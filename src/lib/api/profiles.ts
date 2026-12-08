// src/lib/api/profiles.ts
// Manages the profiles table (linked to auth.users).
// `clientId = null` means platform scope (F3D): no tenant filter.

import { supabase } from '../supabase'

export interface ProfileUpdates {
  first_name?: string
  last_name?: string
  phone?: string
  email?: string
  id_role?: string
  is_active?: boolean
  image_url?: string
  address?: string
  city?: string
  department?: string
  country?: string
  document_type?: string
  document_number?: string
}

function scopeByClient<T>(query: T, clientId?: string | null): T {
  if (clientId) {
    return (query as any).eq('client_id', clientId) as T
  }
  return query
}

// Get all profiles for a tenant (admin view). F3D passes null for all profiles.
export async function getProfiles(clientId?: string | null) {
  let query = supabase
    .from('profiles')
    .select('*, roles(name)')
    .order('last_name', { ascending: true })

  query = scopeByClient(query, clientId)

  const { data, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

// Get a single profile by auth user ID, optionally scoped to a tenant.
export async function getProfileById(id: string, clientId?: string | null) {
  let query = supabase
    .from('profiles')
    .select('*, roles(name)')
    .eq('id', id)

  query = scopeByClient(query, clientId)

  const { data, error } = await query.maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

// Create a profile record (called after auth.signUp).
export async function createProfile(record: {
  id: string // must match auth.users id
  client_id: string | null
  id_role: string
  first_name: string
  last_name: string
  phone?: string
  email?: string
}) {
  const { data, error } = await supabase
    .from('profiles')
    .insert(record)
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

// Upload profile image to storage. F3D (clientId null) uses the `f3d` folder.
export async function uploadProfileImage(
  file: File,
  userId: string,
  clientId?: string | null
): Promise<string> {
  const fileExt = file.name.split('.').pop()
  const folder = clientId ?? 'f3d'
  const filePath = `${folder}/${userId}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, { upsert: true })

  if (uploadError) {
    console.error(uploadError)
    throw uploadError
  }

  const { data: urlData } = supabase.storage
    .from('avatars')
    .getPublicUrl(filePath)

  return urlData.publicUrl
}

// Delete profile image from storage.
export async function deleteProfileImage(imageUrl: string) {
  const path = imageUrl.replace(
    `${import.meta.env.PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/`,
    ''
  )
  if (!path) return

  const { error } = await supabase.storage.from('avatars').remove([path])
  if (error) {
    console.error(error)
    throw error
  }
}

// Update profile fields. F3D passes null to update any profile.
export async function updateProfile(
  id: string,
  updates: ProfileUpdates,
  clientId?: string | null
) {
  let query = supabase
    .from('profiles')
    .update(updates)
    .eq('id', id)

  query = scopeByClient(query, clientId)

  const { data, error } = await query.select().maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

// Soft-disable a profile (set is_active = false) instead of hard delete.
export async function deactivateProfile(id: string, clientId?: string | null) {
  let query = supabase
    .from('profiles')
    .update({ is_active: false })
    .eq('id', id)

  query = scopeByClient(query, clientId)

  const { data, error } = await query.select().maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

// Hard delete — use with caution, prefer deactivateProfile.
export async function deleteProfile(id: string, clientId?: string | null) {
  let query = supabase
    .from('profiles')
    .delete()
    .eq('id', id)

  query = scopeByClient(query, clientId)

  const { data, error } = await query.select('id')

  if (error) {
    console.error(error)
    throw error
  }
  if (!data || data.length === 0) {
    throw new Error('Perfil no encontrado o sin permiso para eliminarlo')
  }
  return true
}
