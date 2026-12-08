import { supabase } from '../supabase'

export async function getPlatformCounts() {
  const [profiles, orders] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('orders').select('id_order', { count: 'exact', head: true })
  ])

  if (profiles.error) {
    console.error(profiles.error)
    throw profiles.error
  }
  if (orders.error) {
    console.error(orders.error)
    throw orders.error
  }

  return {
    users: profiles.count ?? 0,
    orders: orders.count ?? 0
  }
}
