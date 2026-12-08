import React, { useState } from 'react'
import { ChevronDown, ChevronRight, ShoppingBag, Trash2 } from 'lucide-react'
import { Card } from '../ui/Card'
import { PageHeader } from '../ui/PageHeader'
import { StatusBadge } from '../ui/StatusBadge'
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner'
import { TenantSelect } from '../admin/TenantSelect'
import { useAuth, ROLE_NAMES } from '../../context/AuthContext'
import { useTenantScope } from '../../hooks/useTenantScope'
import { useData } from '../../hooks/useData'
import { getOrders, updateOrderStatus, deleteOrder } from '../../lib/api/orders'
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_TONES,
  formatDate,
  formatMoney,
} from '../../lib/labels'

export const OrdersManager: React.FC = () => {
  const { profile, hasRole } = useAuth()
  const isF3D = hasRole(ROLE_NAMES.F3D)
  const isAdmin = hasRole(ROLE_NAMES.ADMIN)
  const isManager = hasRole(ROLE_NAMES.MANAGER)
  const isCustomer = hasRole(ROLE_NAMES.CUSTOMER)
  const canManage = isF3D || isAdmin || isManager

  const scope = useTenantScope()
  const { data: orders, isLoading, error, reload } = useData(
    () => {
      if (!profile) return Promise.resolve([])
      if (isCustomer) return getOrders(null)
      if (scope.loading || !scope.clientId) return Promise.resolve([])
      return getOrders(scope.clientId)
    },
    [profile?.id, isCustomer, scope.clientId, scope.loading]
  )

  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [statusSaving, setStatusSaving] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const toggleExpanded = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleStatusChange = async (order: any, status: string) => {
    if (!scope.clientId) return
    setActionError(null)
    setStatusSaving(order.id_order)
    try {
      await updateOrderStatus(order.id_order, status as any, scope.clientId)
      await reload()
    } catch (err: any) {
      console.error(err)
      setActionError(err?.message ?? 'No se pudo actualizar el estado del pedido')
    } finally {
      setStatusSaving(null)
    }
  }

  const handleDelete = async (order: any) => {
    if (!isF3D) return
    if (!window.confirm(`¿Eliminar el pedido ${order.order_number}?`)) return
    setActionError(null)
    setDeleting(order.id_order)
    try {
      await deleteOrder(order.id_order, scope.clientId)
      await reload()
    } catch (err: any) {
      console.error(err)
      setActionError(err?.message ?? 'No se pudo eliminar el pedido')
    } finally {
      setDeleting(null)
    }
  }

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />
  if (!isCustomer && scope.error) return <ErrorMessage message={scope.error} />
  if ((!isCustomer && scope.loading) || isLoading) return <LoadingSpinner message="Cargando pedidos..." />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div className="space-y-6">
      <PageHeader
        title={isCustomer ? 'Mis pedidos' : 'Pedidos'}
        description={
          isCustomer
            ? 'Tus pedidos en todas las empresas.'
            : isF3D
              ? 'Pedidos de la empresa seleccionada.'
              : 'Pedidos registrados en tu empresa.'
        }
        actions={
          isCustomer ? undefined : (
            <TenantSelect
              isF3D={scope.isF3D}
              clients={scope.clients}
              value={scope.clientId}
              onChange={scope.setClientId}
            />
          )
        }
      />

      {actionError && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 p-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      {!isCustomer && !scope.clientId ? (
        <Card className="p-5 sm:p-6">
          <p className="text-sm text-ink-muted">
            No hay una empresa seleccionada. {isF3D ? 'Elige un tenant para ver sus pedidos.' : 'Tu perfil no tiene empresa asignada.'}
          </p>
        </Card>
      ) : (orders ?? []).length === 0 ? (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-ink-muted">
            <ShoppingBag size={40} className="opacity-40" aria-hidden="true" />
            <p className="text-base font-medium">Todavía no hay pedidos.</p>
            <p className="text-sm">Los pedidos creados desde la tienda aparecerán aquí.</p>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[820px]">
              <caption className="sr-only">Lista de pedidos</caption>
              <thead>
                <tr>
                  <th scope="col" aria-label="Expandir ítems" />
                  <th scope="col">Pedido</th>
                  <th scope="col">Cliente</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="text-right">Total</th>
                  <th scope="col">Fecha</th>
                  <th scope="col" className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {(orders ?? []).map((order: any) => {
                  const customer = order.profiles
                  const isGuest = !customer
                  const customerName = customer
                    ? `${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim() || customer.email
                    : order.guest_name ?? 'Invitado'
                  const customerEmail = customer?.email ?? order.guest_email ?? null
                  const isOpen = Boolean(expanded[order.id_order])
                  const items = order.order_items ?? []

                  return (
                    <React.Fragment key={order.id_order}>
                      <tr className="align-top">
                        <td>
                          <button
                            type="button"
                            onClick={() => toggleExpanded(order.id_order)}
                            aria-expanded={isOpen}
                            aria-label={`${isOpen ? 'Ocultar' : 'Mostrar'} ítems del pedido ${order.order_number}`}
                            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                          >
                            {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                          </button>
                        </td>
                        <td>
                          <p className="font-semibold text-ink">{order.order_number}</p>
                          <p className="text-xs text-ink-muted">
                            {order.clients?.name ?? '—'} · {items.length} {items.length === 1 ? 'ítem' : 'ítems'}
                          </p>
                        </td>
                        <td>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium text-ink">{customerName}</p>
                            {isGuest && <StatusBadge tone="neutral">Invitado</StatusBadge>}
                          </div>
                          {customerEmail && customerEmail !== customerName && (
                            <p className="text-xs text-ink-muted">{customerEmail}</p>
                          )}
                        </td>
                        <td>
                          {canManage ? (
                            <select
                              value={order.status}
                              onChange={(event) => handleStatusChange(order, event.target.value)}
                              disabled={statusSaving === order.id_order}
                              aria-label={`Estado del pedido ${order.order_number}`}
                              className="input-field py-1.5 pr-8 text-sm disabled:opacity-60"
                            >
                              {ORDER_STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <StatusBadge tone={ORDER_STATUS_TONES[order.status] ?? 'neutral'}>
                              {ORDER_STATUS_LABELS[order.status] ?? order.status}
                            </StatusBadge>
                          )}
                        </td>
                        <td className="table-num font-semibold text-ink">
                          {formatMoney(order.total)}
                        </td>
                        <td className="text-sm text-ink-muted">
                          {formatDate(order.created_at)}
                        </td>
                        <td>
                          <div className="flex justify-end">
                            {isF3D ? (
                              <button
                                type="button"
                                onClick={() => handleDelete(order)}
                                disabled={deleting === order.id_order}
                                aria-label={`Eliminar pedido ${order.order_number}`}
                                className="rounded-lg p-2 text-danger transition-colors hover:bg-danger/10 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                              >
                                <Trash2 size={18} />
                              </button>
                            ) : (
                              <span className="text-xs text-ink-muted">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-muted/40">
                          <td />
                          <td colSpan={6}>
                            {isGuest && (order.guest_phone || order.guest_address) && (
                              <div className="mb-2 space-y-1 text-xs text-ink-muted">
                                {order.guest_phone && <p>Teléfono: {order.guest_phone}</p>}
                                {order.guest_address && <p>Dirección: {order.guest_address}</p>}
                              </div>
                            )}
                            {items.length === 0 ? (
                              <p className="text-sm text-ink-muted">Este pedido no tiene ítems.</p>
                            ) : (
                              <ul className="space-y-1.5">
                                {items.map((item: any) => (
                                  <li
                                    key={item.id_order_item}
                                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                                  >
                                    <span className="text-ink">
                                      {item.products?.name ?? 'Producto'}
                                      <span className="text-ink-muted"> × {item.quantity}</span>
                                    </span>
                                    <span className="text-ink-muted">
                                      {formatMoney(item.unit_price)} c/u ·{' '}
                                      <span className="font-medium text-ink">
                                        {formatMoney(item.subtotal)}
                                      </span>
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {order.notes && (
                              <p className="mt-2 text-xs text-ink-muted">Nota: {order.notes}</p>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
