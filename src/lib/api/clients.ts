// src/lib/api/clients.ts
// CRUD for the clients (tenant) table. Platform-level; tenants read active rows.

import { supabase } from '../supabase'

export interface ClientRecord {
  name: string
  slug: string
  legal_name?: string
  description?: string
  contact_email?: string
  city?: string
  country?: string
  primary_color?: string
  secondary_color?: string
  website?: string
  allow_configurator?: boolean
}

export interface ClientUpdates extends Partial<ClientRecord> {
  is_active?: boolean
}

// Active tenants by default (keeps RegisterForm/ProductGrid working).
// F3D passes { includeInactive: true } to manage every tenant.
export async function getClients(options?: { includeInactive?: boolean }) {
  let query = supabase
    .from('clients')
    .select('*')
    .order('name', { ascending: true })

  if (!options?.includeInactive) {
    query = query.eq('is_active', true)
  }

  const { data, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return data ?? []
}

export async function getClientById(id: string) {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id_client', id)
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function createClient(record: ClientRecord) {
  const { data, error } = await supabase
    .from('clients')
    .insert(record)
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function updateClient(id: string, updates: ClientUpdates) {
  const { data, error } = await supabase
    .from('clients')
    .update(updates)
    .eq('id_client', id)
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function deleteClient(id: string) {
  const { data, error } = await supabase
    .from('clients')
    .delete()
    .eq('id_client', id)
    .select('id_client')

  if (error) {
    console.error(error)
    throw error
  }
  if (!data || data.length === 0) {
    throw new Error('Cliente no encontrado o sin permiso para eliminarlo')
  }
  return true
}
