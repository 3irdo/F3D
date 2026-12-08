// src/lib/api/categories.ts
// CRUD for product_categories. Categories belong to a tenant (client_id).

import { supabase } from '../supabase'

export interface CategoryRecord {
  name: string
  slug: string
  description?: string
  sort_order?: number
  is_active?: boolean
}

export async function getCategories(clientId?: string | null) {
  let query = supabase
    .from('product_categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { data, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function getCategoryById(id: string, clientId: string) {
  const { data, error } = await supabase
    .from('product_categories')
    .select('*')
    .eq('id_category', id)
    .eq('client_id', clientId)
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function createCategory(record: CategoryRecord, clientId: string) {
  const { data, error } = await supabase
    .from('product_categories')
    .insert({ ...record, client_id: clientId } as any)
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function updateCategory(
  id: string,
  updates: Partial<CategoryRecord>,
  clientId: string
) {
  const { data, error } = await supabase
    .from('product_categories')
    .update(updates as any)
    .eq('id_category', id)
    .eq('client_id', clientId)
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function deleteCategory(id: string, clientId: string) {
  const { error } = await supabase
    .from('product_categories')
    .delete()
    .eq('id_category', id)
    .eq('client_id', clientId)

  if (error) {
    console.error(error)
    throw error
  }
  return true
}
