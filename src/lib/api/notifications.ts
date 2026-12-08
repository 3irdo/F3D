// src/lib/api/notifications.ts
// Notifications are always scoped per user. `clientId = null` means platform
// scope (F3D): only the user_id filter applies.

import { supabase } from '../supabase'

export interface Notification {
  id_notification: string
  client_id: string | null
  user_id: string
  title: string
  message: string
  type: string
  audience?: string
  is_read: boolean | null
  link: string | null
  created_at: string | null
}

export async function notifyRole(
  clientId: string | null,
  roleName: string,
  data: { title: string; message: string; type?: string; link?: string }
): Promise<void> {
  let query = supabase
    .from('profiles')
    .select('id, roles!inner(name)')
    .eq('roles.name', roleName)
    .eq('is_active', true)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { data: profiles, error } = await query

  if (error) {
    console.error(error)
    return
  }

  const notifications = (profiles ?? []).map((p: any) => ({
    client_id: clientId,
    user_id: p.id,
    title: data.title,
    message: data.message,
    type: data.type ?? 'info',
    link: data.link ?? null,
  }))

  if (notifications.length === 0) return

  const { error: insertError } = await supabase
    .from('notifications')
    .insert(notifications as any)

  if (insertError) {
    console.error(insertError)
  }
}

export async function getNotifications(
  userId: string,
  clientId?: string | null,
  onlyUnread = false
): Promise<Notification[]> {
  let query = supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  if (onlyUnread) {
    query = query.eq('is_read', false)
  }

  const { data, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return (data ?? []) as Notification[]
}

export async function getUnreadCount(
  userId: string,
  clientId?: string | null
): Promise<number> {
  let query = supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { count, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return count ?? 0
}

export async function createNotification(record: {
  client_id: string | null
  user_id: string
  title: string
  message: string
  type?: string
  audience?: string
  link?: string
}): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .insert({
      client_id: record.client_id,
      user_id: record.user_id,
      title: record.title,
      message: record.message,
      type: (record.type ?? 'info') as any,
      audience: (record.audience ?? 'USER') as any,
      link: record.link ?? null,
    })

  if (error) {
    console.error(error)
    throw error
  }
}

export async function markAsRead(
  id: string,
  userId: string,
  clientId?: string | null
): Promise<void> {
  let query = supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id_notification', id)
    .eq('user_id', userId)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { error } = await query

  if (error) {
    console.error(error)
    throw error
  }
}

export async function markAllAsRead(
  userId: string,
  clientId?: string | null
): Promise<void> {
  let query = supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { error } = await query

  if (error) {
    console.error(error)
    throw error
  }
}

export async function deleteNotification(
  id: string,
  userId: string,
  clientId?: string | null
): Promise<void> {
  let query = supabase
    .from('notifications')
    .delete()
    .eq('id_notification', id)
    .eq('user_id', userId)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { error } = await query

  if (error) {
    console.error(error)
    throw error
  }
}
