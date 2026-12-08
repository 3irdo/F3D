// src/lib/api/platform.ts
// Platform-wide metrics for the F3D role (not tenant scoped).

import { supabase } from '../supabase'

export interface PlatformCounts {
  clients: number
  users: number
  products: number
  orders: number
  pendingOrders: number
  revenuePaid: number
}

function unwrap<T>(result: { data: T; error: unknown }, label: string): T {
  if (result.error) {
    console.error(label, result.error)
    throw result.error
  }
  return result.data
}

export async function getPlatformCounts(): Promise<PlatformCounts> {
  const [clients, users, products, orders, pendingOrders, paidPayments] = await Promise.all([
    supabase.from('clients').select('id_client', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('products').select('id_product', { count: 'exact', head: true }),
    supabase.from('orders').select('id_order', { count: 'exact', head: true }),
    supabase
      .from('orders')
      .select('id_order', { count: 'exact', head: true })
      .eq('status', 'PENDING'),
    supabase.from('payments').select('amount').eq('status', 'PAID'),
  ])

  unwrap(clients, 'clients')
  unwrap(users, 'users')
  unwrap(products, 'products')
  unwrap(orders, 'orders')
  unwrap(pendingOrders, 'pendingOrders')
  const payments = unwrap(paidPayments, 'revenuePaid') ?? []

  const revenuePaid = payments.reduce(
    (sum, payment: any) => sum + Number(payment.amount ?? 0),
    0
  )

  return {
    clients: clients.count ?? 0,
    users: users.count ?? 0,
    products: products.count ?? 0,
    orders: orders.count ?? 0,
    pendingOrders: pendingOrders.count ?? 0,
    revenuePaid,
  }
}

export async function getRecentOrders(limit = 5) {
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id_order, order_number, status, total, created_at, clients!orders_client_id_fkey(id_client, name), profiles!orders_customer_id_fkey(id, first_name, last_name, email)'
    )
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error(error)
    throw error
  }
  return data
}
