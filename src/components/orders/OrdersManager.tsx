import React, { useState } from 'react'
import { ChevronDown, ChevronRight, ShoppingBag, Trash2 } from 'lucide-react'
import { Card } from '../ui/Card'
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner'
import { TenantSelect } from '../admin/TenantSelect'
import { useAuth, ROLE_NAMES } from '../../context/AuthContext'
import { useTenantScope } from '../../hooks/useTenantScope'
import { useData } from '../../hooks/useData'
import { getOrders, updateOrderStatus, deleteOrder } from '../../lib/api/orders'
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_STYLES,
  formatDate,
  formatMoney,
} from '../../lib/labels'

export const OrdersManager: React.FC = () => {
  const { profile, hasRole } = useAuth()
  const isF3D = hasRole(ROLE_NAMES.F3D)
  const isAdmin = hasRole(ROLE_NAMES.ADMIN)
  const canManage = isF3D || isAdmin

  const scope = useTenantScope()
  const { data: orders, isLoading, error, reload } = useData(
    () => (scope.loading || !scope.clientId ? Promise.resolve([]) : getOrders(scope.clientId)),
    [scope.clientId, scope.loading]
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
  if (scope.error) return <ErrorMessage message={scope.error} />
  if (scope.loading || isLoading) return <LoadingSpinner message="Cargando pedidos..." />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-dark">Pedidos</h1>
          <p className="text-sm text-text-secondary mt-1">
            {isF3D
              ? 'Pedidos de la empresa seleccionada.'
              : 'Pedidos registrados en tu empresa.'}
          </p>
        </div>
        <TenantSelect
          isF3D={scope.isF3D}
          clients={scope.clients}
          value={scope.clientId}
          onChange={scope.setClientId}
        />
      </div>

      {actionError && (
        <div role="alert" className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
          {actionError}
        </div>
      )}

      {!scope.clientId ? (
        <Card>
          <p className="text-text-secondary text-sm">
            No hay una empresa seleccionada. {isF3D ? 'Elige un tenant para ver sus pedidos.' : 'Tu perfil no tiene empresa asignada.'}
          </p>
        </Card>
      ) : (orders ?? []).length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-10 text-text-secondary gap-3">
            <ShoppingBag size={40} className="opacity-40" aria-hidden="true" />
            <p className="text-base font-medium">Todavía no hay pedidos.</p>
            <p className="text-sm">Los pedidos creados desde la tienda aparecerán aquí.</p>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <caption className="sr-only">Lista de pedidos</caption>
              <thead>
                <tr className="border-b border-gray-200">
                  <th scope="col" className="w-10 py-4 px-2" aria-label="Expandir ítems" />
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Pedido</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Cliente</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Estado</th>
                  <th scope="col" className="text-right py-4 px-4 font-semibold text-text-primary">Total</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Fecha</th>
                  <th scope="col" className="text-right py-4 px-4 font-semibold text-text-primary">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {(orders ?? []).map((order: any) => {
                  const customer = order.profiles
                  const customerName = customer
                    ? `${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim() || customer.email
                    : '—'
                  const isOpen = Boolean(expanded[order.id_order])
                  const items = order.order_items ?? []

                  return (
                    <React.Fragment key={order.id_order}>
                      <tr className="border-b border-gray-100 hover:bg-gray-50 align-top">
                        <td className="py-4 px-2">
                          <button
                            type="button"
                            onClick={() => toggleExpanded(order.id_order)}
                            aria-expanded={isOpen}
                            aria-label={`${isOpen ? 'Ocultar' : 'Mostrar'} ítems del pedido ${order.order_number}`}
                            className="p-1.5 rounded-lg text-text-secondary hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                          </button>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-semibold text-primary-dark">{order.order_number}</p>
                          <p className="text-xs text-text-secondary">
                            {order.clients?.name ?? '—'} · {items.length} {items.length === 1 ? 'ítem' : 'ítems'}
                          </p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-sm font-medium text-text-primary">{customerName}</p>
                          {customer?.email && customer?.email !== customerName && (
                            <p className="text-xs text-text-secondary">{customer.email}</p>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          {canManage ? (
                            <select
                              value={order.status}
                              onChange={(event) => handleStatusChange(order, event.target.value)}
                              disabled={statusSaving === order.id_order}
                              aria-label={`Estado del pedido ${order.order_number}`}
                              className="input-field text-sm py-1.5 pr-8 disabled:opacity-60"
                            >
                              {ORDER_STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                                ORDER_STATUS_STYLES[order.status] ?? 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {ORDER_STATUS_LABELS[order.status] ?? order.status}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right font-semibold text-primary">
                          {formatMoney(order.total)}
                        </td>
                        <td className="py-4 px-4 text-sm text-text-secondary">
                          {formatDate(order.created_at)}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex justify-end">
                            {isF3D ? (
                              <button
                                type="button"
                                onClick={() => handleDelete(order)}
                                disabled={deleting === order.id_order}
                                aria-label={`Eliminar pedido ${order.order_number}`}
                                className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                              >
                                <Trash2 size={18} />
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="border-b border-gray-100 bg-slate-50/70">
                          <td />
                          <td colSpan={6} className="py-3 px-4">
                            {items.length === 0 ? (
                              <p className="text-sm text-text-secondary">Este pedido no tiene ítems.</p>
                            ) : (
                              <ul className="space-y-1.5">
                                {items.map((item: any) => (
                                  <li
                                    key={item.id_order_item}
                                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                                  >
                                    <span className="text-text-primary">
                                      {item.products?.name ?? 'Producto'}
                                      <span className="text-text-secondary"> × {item.quantity}</span>
                                    </span>
                                    <span className="text-text-secondary">
                                      {formatMoney(item.unit_price)} c/u ·{' '}
                                      <span className="font-medium text-text-primary">
                                        {formatMoney(item.subtotal)}
                                      </span>
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {order.notes && (
                              <p className="text-xs text-text-secondary mt-2">Nota: {order.notes}</p>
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
