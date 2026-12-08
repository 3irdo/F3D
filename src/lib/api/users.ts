// src/lib/api/users.ts
// Profile-based user management. `clientId = null` means platform scope (F3D).

import { supabase } from '../supabase'

function scopeByClient<T>(query: T, clientId?: string | null): T {
  if (clientId) {
    return (query as any).eq('client_id', clientId) as T
  }
  return query
}

export async function getUsers(clientId?: string | null) {
  let query = supabase
    .from('profiles')
    .select('*')

  query = scopeByClient(query, clientId)

  const { data, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function getUserById(id: string, clientId?: string | null) {
  let query = supabase
    .from('profiles')
    .select('*')
    .eq('id', id)

  query = scopeByClient(query, clientId)

  const { data, error } = await query.maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function createUser(record: any, clientId?: string | null) {
  const { data, error } = await supabase
    .from('profiles')
    .insert({ ...record, client_id: clientId ?? record?.client_id ?? null })
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function updateUser(id: string, updates: any, clientId?: string | null) {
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

export async function deleteUser(id: string, clientId?: string | null) {
  let query = supabase
    .from('profiles')
    .delete()
    .eq('id', id)

  query = scopeByClient(query, clientId)

  const { error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return true
}
