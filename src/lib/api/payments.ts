// src/lib/api/payments.ts
// Payments CRUD. Column is `user_id` (renamed from the legacy `id_user`).
// `clientId = null` means platform scope (F3D): no tenant filter.

import { supabase } from '../supabase'

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'
export type PaymentType = 'SUBSCRIPTION' | 'ORDER' | 'STL_DOWNLOAD'
export type PaymentMethod = 'CASH' | 'TRANSFER' | 'CARD' | 'ONLINE'

export interface PaymentRecord {
  user_id?: string
  /** Legacy alias kept while the old payment form is migrated. */
  id_user?: string
  amount: number
  currency?: string
  payment_method?: PaymentMethod
  status?: PaymentStatus
  payment_type?: PaymentType
  concept?: string | null
  provider?: string | null
  provider_reference?: string | null
  client_id?: string | null
}

const PAYMENT_SELECT =
  '*, profiles!payments_user_id_fkey(first_name, last_name, email), clients!payments_client_id_fkey(id_client, name)'

function scopeByClient<T>(query: T, clientId?: string | null): T {
  if (clientId) {
    return (query as any).eq('client_id', clientId) as T
  }
  return query
}

export async function getPayments(clientId?: string | null) {
  let query = supabase
    .from('payments')
    .select(PAYMENT_SELECT)
    .order('created_at', { ascending: false })

  query = scopeByClient(query, clientId)

  const { data, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function getPaymentsByUserId(userId: string, clientId?: string | null) {
  let query = supabase
    .from('payments')
    .select(PAYMENT_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  query = scopeByClient(query, clientId)

  const { data, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function getPaymentById(id: string, clientId?: string | null) {
  let query = supabase
    .from('payments')
    .select(PAYMENT_SELECT)
    .eq('id_payment', id)

  query = scopeByClient(query, clientId)

  const { data, error } = await query.maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function createPayment(record: PaymentRecord, clientId?: string | null) {
  const userId = record.user_id ?? record.id_user
  if (!userId) {
    throw new Error('createPayment requiere user_id')
  }

  const payload = {
    user_id: userId,
    amount: record.amount,
    currency: record.currency ?? 'COP',
    payment_method: record.payment_method ?? 'CARD',
    status: record.status ?? 'PENDING',
    payment_type: record.payment_type ?? 'ORDER',
    concept: record.concept ?? null,
    provider: record.provider ?? null,
    provider_reference: record.provider_reference ?? null,
    client_id: clientId ?? record.client_id ?? null,
  }

  const { data, error } = await supabase
    .from('payments')
    .insert(payload as any)
    .select(PAYMENT_SELECT)
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function updatePayment(
  id: string,
  updates: Partial<PaymentRecord>,
  clientId?: string | null
) {
  const { id_user, user_id, ...rest } = updates as PaymentRecord
  const patch: Record<string, any> = { ...rest }
  const nextUserId = user_id ?? id_user
  if (nextUserId) patch.user_id = nextUserId

  let query = supabase
    .from('payments')
    .update(patch as any)
    .eq('id_payment', id)

  query = scopeByClient(query, clientId)

  const { data, error } = await query.select(PAYMENT_SELECT).maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function deletePayment(id: string, clientId?: string | null) {
  let query = supabase
    .from('payments')
    .delete()
    .eq('id_payment', id)

  query = scopeByClient(query, clientId)

  const { data, error } = await query.select('id_payment')

  if (error) {
    console.error(error)
    throw error
  }
  if (!data || data.length === 0) {
    throw new Error('Pago no encontrado o sin permiso para eliminarlo')
  }
  return true
}
