// src/lib/api/orders.ts
// Orders + order items. Totals are computed by the database triggers
// (set_order_item_subtotal / recalculate_order_totals); never send totals.
// `clientId = null` means platform scope (F3D): no tenant filter.

import type { Json } from '../database.types.generated'
import { supabase } from '../supabase'

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'READY'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'

export interface OrderItemInput {
  product_id: string
  quantity: number
  unit_price: number
  customization?: Json
}

export interface CreateOrderInput {
  client_id: string
  customer_id: string
  items: OrderItemInput[]
  shipping?: number
  notes?: string
}

export interface GuestOrderInput {
  name: string
  email: string
  phone?: string
  address?: string
  notes?: string
}

export interface GuestOrderResult {
  id_order: string
  order_number: string
  total: number
  client_id: string
  client_name: string
}

const ORDER_SELECT =
  '*, clients!orders_client_id_fkey(id_client, name, slug), profiles!orders_customer_id_fkey(id, first_name, last_name, email), order_items(*, products(id_product, name, price, image_url))'

export async function getOrders(clientId?: string | null) {
  let query = supabase
    .from('orders')
    .select(ORDER_SELECT)
    .order('created_at', { ascending: false })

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

export async function getOrderById(id: string, clientId?: string | null) {
  let query = supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('id_order', id)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { data, error } = await query.maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function createOrder(input: CreateOrderInput) {
  if (!input.items || input.items.length === 0) {
    throw new Error('El pedido debe tener al menos un producto')
  }

  // El precio lo resuelve la RPC contra products.price; unit_price se ignora.
  // client_id y customer_id también los deriva la RPC desde el perfil del caller.
  const p_items = input.items.map((item) => ({
    product_id: item.product_id,
    quantity: item.quantity,
  }))

  const { data, error } = await (supabase.rpc as any)('place_order', {
    p_items,
    p_notes: input.notes ?? null,
  })

  if (error) {
    console.error(error)
    throw error
  }

  const order = data as {
    id_order: string
    order_number: string
    total: number
  } | null

  if (!order) throw new Error('No se pudo crear el pedido')

  return order
}

export async function createGuestOrder(
  items: { product_id: string; quantity: number }[],
  guest: GuestOrderInput
): Promise<GuestOrderResult[]> {
  const { data, error } = await (supabase.rpc as any)('place_order_guest', {
    p_items: items,
    p_guest: guest,
    p_notes: guest.notes ?? null,
  })

  if (error) {
    console.error(error)
    throw error
  }

  return (data ?? []) as GuestOrderResult[]
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
  clientId?: string | null
) {
  let query = supabase
    .from('orders')
    .update({ status })
    .eq('id_order', id)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { data, error } = await query.select(ORDER_SELECT).maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function deleteOrder(id: string, clientId?: string | null) {
  // Lee los ítems antes de borrar para poder reponer el stock.
  const { data: items, error: itemsError } = await supabase
    .from('order_items')
    .select('product_id, quantity')
    .eq('order_id', id)

  if (itemsError) {
    console.error(itemsError)
    throw itemsError
  }

  let query = supabase
    .from('orders')
    .delete()
    .eq('id_order', id)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { data: deleted, error } = await query.select('id_order')

  if (error) {
    console.error(error)
    throw error
  }
  if (!deleted || deleted.length === 0) {
    throw new Error('Pedido no encontrado o sin permiso para eliminarlo')
  }

  const quantities = new Map<string, number>()
  for (const item of items ?? []) {
    quantities.set(
      item.product_id,
      (quantities.get(item.product_id) ?? 0) + item.quantity
    )
  }

  for (const [productId, quantity] of quantities) {
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('stock')
      .eq('id_product', productId)
      .maybeSingle()

    if (fetchError) {
      console.error(fetchError)
      throw fetchError
    }
    if (!product) {
      throw new Error(`Producto no encontrado al reponer stock: ${productId}`)
    }

    const { error: updateError } = await supabase
      .from('products')
      .update({ stock: product.stock + quantity })
      .eq('id_product', productId)

    if (updateError) {
      console.error(updateError)
      throw updateError
    }
  }

  return true
}
