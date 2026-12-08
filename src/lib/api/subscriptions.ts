// src/lib/api/subscriptions.ts
// B2B subscriptions per tenant. `clientId = null` means platform scope (F3D).

import { supabase } from '../supabase'

export type SubscriptionStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED'

export interface SubscriptionUpdates {
  plan_id?: string
  status?: SubscriptionStatus
  current_period_end?: string
}

const SUBSCRIPTION_SELECT =
  '*, plans!subscriptions_plan_id_fkey(*), clients!subscriptions_client_id_fkey(id_client, name, slug)'

export async function getSubscriptions(clientId?: string | null) {
  let query = supabase
    .from('subscriptions')
    .select(SUBSCRIPTION_SELECT)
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

export async function getSubscriptionByClient(clientId: string) {
  const { data, error } = await supabase
    .from('subscriptions')
    .select(SUBSCRIPTION_SELECT)
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function updateSubscription(
  id: string,
  updates: SubscriptionUpdates,
  clientId?: string | null
) {
  let query = supabase
    .from('subscriptions')
    .update(updates as any)
    .eq('id_subscription', id)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { data, error } = await query.select(SUBSCRIPTION_SELECT).maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}
