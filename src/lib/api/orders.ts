// src/lib/api/orders.ts
// Orders + order items. Totals are computed by the database triggers
// (set_order_item_subtotal / recalculate_order_totals); never send totals.
// `clientId = null` means platform scope (F3D): no tenant filter.

import { supabase } from '../supabase'

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'READY'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'

export interface CreateOrderInput {
  items: { product_id: string; quantity: number }[]
  notes?: string
}

export interface GuestOrderInput {
  name: string
  email: string
  phone?: string
  address?: string
  notes?: string
}

export interface OrderResult {
  id_order: string
  order_number: string
  total: number
  client_id: string
  client_name: string
}

export type GuestOrderResult = OrderResult

export interface TrackedOrderItem {
  name: string
  quantity: number
  unit_price: number
  subtotal: number
}

export interface TrackedOrder {
  order_number: string
  status: OrderStatus
  created_at: string
  total: number
  client_name: string
  items: TrackedOrderItem[]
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

export async function createOrder(input: CreateOrderInput): Promise<OrderResult[]> {
  if (!input.items || input.items.length === 0) {
    throw new Error('El pedido debe tener al menos un producto')
  }

  // La RPC valida stock/precios y crea una orden por tenant.
  const { data, error } = await (supabase.rpc as any)('place_order', {
    p_items: input.items,
    p_notes: input.notes ?? null,
  })

  if (error) {
    console.error(error)
    throw error
  }

  return (data ?? []) as OrderResult[]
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

export async function trackOrder(
  orderNumber: string,
  email: string
): Promise<TrackedOrder> {
  const { data, error } = await (supabase.rpc as any)('track_order', {
    p_order_number: orderNumber,
    p_email: email,
  })

  if (error) {
    console.error(error)
    throw error
  }

  return data as TrackedOrder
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
