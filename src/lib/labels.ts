// src/lib/labels.ts
// Etiquetas en español para los enums de F3DB y las opciones de formularios.

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  IN_PRODUCTION: 'En producción',
  READY: 'Listo',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
}

export const ORDER_STATUS_OPTIONS = Object.entries(ORDER_STATUS_LABELS).map(
  ([value, label]) => ({ value, label })
)

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export const ORDER_STATUS_TONES: Record<string, StatusTone> = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  IN_PRODUCTION: 'info',
  READY: 'info',
  SHIPPED: 'info',
  DELIVERED: 'success',
  CANCELLED: 'danger',
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
  ONLINE: 'En línea',
}

export const PAYMENT_METHOD_OPTIONS = Object.entries(PAYMENT_METHOD_LABELS).map(
  ([value, label]) => ({ value, label })
)

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  PAID: 'Pagado',
  FAILED: 'Fallido',
  REFUNDED: 'Reembolsado',
}

export const PAYMENT_STATUS_TONES: Record<string, StatusTone> = {
  PENDING: 'warning',
  PAID: 'success',
  FAILED: 'danger',
  REFUNDED: 'neutral',
}

export const PAYMENT_TYPE_LABELS: Record<string, string> = {
  SUBSCRIPTION: 'Suscripción',
  ORDER: 'Pedido',
  STL_DOWNLOAD: 'Descarga STL',
}

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  INVOICE: 'Factura',
  CONTRACT: 'Contrato',
  SPEC: 'Especificación',
  OTHER: 'Otro',
}

export const DOCUMENT_TYPE_OPTIONS = Object.entries(DOCUMENT_TYPE_LABELS).map(
  ([value, label]) => ({ value, label })
)

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  TRIAL: 'Prueba',
  ACTIVE: 'Activa',
  PAST_DUE: 'Vencida',
  CANCELLED: 'Cancelada',
}

export const SUBSCRIPTION_STATUS_TONES: Record<string, StatusTone> = {
  TRIAL: 'info',
  ACTIVE: 'success',
  PAST_DUE: 'warning',
  CANCELLED: 'neutral',
}

export const ROLE_LABELS: Record<string, string> = {
  F3D: 'Plataforma',
  ADMIN: 'Administrador',
  MANAGER: 'Gestor',
  CUSTOMER: 'Cliente',
}

export const ROLE_TONES: Record<string, StatusTone> = {
  F3D: 'info',
  ADMIN: 'info',
  MANAGER: 'warning',
  CUSTOMER: 'neutral',
}

export const moneyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatMoney(value: number | string | null | undefined) {
  return moneyFormatter.format(Number(value ?? 0))
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateFormatter.format(date)
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateTimeFormatter.format(date)
}
