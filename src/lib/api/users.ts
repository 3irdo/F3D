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

export interface CreateTenantUserInput {
  email: string
  password: string
  first_name: string
  last_name?: string
  phone?: string
  role: 'CUSTOMER' | 'MANAGER' | 'ADMIN'
  client_id?: string
}

export interface CreateTenantUserResult {
  user: {
    id: string
    email: string
    role: string
    client_id: string | null
  }
}

// Alta de usuarios vía Edge Function con service role.
// El tenant y los roles permitidos se validan en el servidor.
export async function createTenantUser(
  input: CreateTenantUserInput
): Promise<CreateTenantUserResult> {
  const { data, error } = await supabase.functions.invoke('admin-create-user', {
    body: input,
  })

  if (error) {
    console.error(error)

    let message = (data as { error?: string } | null)?.error
    const context = (error as { context?: Response }).context

    if (!message && context && typeof context.clone === 'function') {
      try {
        const body = await context.clone().json()
        message = (body as { error?: string })?.error
      } catch {
        // El body no era JSON; se usa el mensaje genérico.
      }
    }

    throw new Error(message ?? error.message ?? 'No se pudo crear el usuario')
  }

  if ((data as { error?: string } | null)?.error) {
    throw new Error((data as { error: string }).error)
  }

  return data as CreateTenantUserResult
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
