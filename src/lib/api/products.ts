// src/lib/api/products.ts
// CRUD for the products table. All tenant queries scoped by client_id.

import type { Json } from '../database.types.generated'
import { supabase } from '../supabase'

export interface ProductInput {
  name: string
  price: number
  stock: number
  description?: string
  image_url?: string | null
  category_id?: string | null
  material?: string | null
  dimensions?: Json | null
  is_customizable?: boolean
  is_active?: boolean
}

export interface ProductUpdates {
  name?: string
  price?: number
  stock?: number
  description?: string
  image_url?: string | null
  category_id?: string | null
  material?: string | null
  dimensions?: Json | null
  is_customizable?: boolean
  is_active?: boolean
}

export async function getProducts(clientId?: string | null) {
  let query = supabase
    .from('products')
    .select('*')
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

export async function getProductById(id: string, clientId: string) {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id_product', id)
    .eq('client_id', clientId)
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function uploadProductImage(
  file: File,
  productId: string,
  clientId: string
): Promise<string> {
  const fileExt = file.name.split('.').pop()
  const filePath = `${clientId}/${productId}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('products')
    .upload(filePath, file, { upsert: true })

  if (uploadError) {
    console.error(uploadError)
    throw uploadError
  }

  const { data: urlData } = supabase.storage
    .from('products')
    .getPublicUrl(filePath)

  return urlData.publicUrl
}

export async function deleteProductImage(imageUrl: string) {
  const path = imageUrl.replace(
    `${import.meta.env.PUBLIC_SUPABASE_URL}/storage/v1/object/public/products/`,
    ''
  )
  if (!path) return

  const { error } = await supabase.storage.from('products').remove([path])
  if (error) {
    console.error(error)
    throw error
  }
}

export async function createProduct(record: ProductInput, clientId: string) {
  const { data, error } = await supabase
    .from('products')
    .insert({ ...record, client_id: clientId } as any)
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function updateProduct(
  id: string,
  updates: ProductUpdates,
  clientId: string
) {
  const { data, error } = await supabase
    .from('products')
    .update(updates as any)
    .eq('id_product', id)
    .eq('client_id', clientId)
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function deleteProduct(id: string, clientId: string) {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id_product', id)
    .eq('client_id', clientId)

  if (error) {
    console.error(error)
    throw error
  }
  return true
}
