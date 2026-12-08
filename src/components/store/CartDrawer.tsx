import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, LogIn } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { createOrder, createGuestOrder } from '../../lib/api/orders';
import { withBase } from '../../lib/withBase';
import { formatMoney } from '../../lib/labels';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ConfirmedOrder {
  id_order: string;
  order_number: string;
  total: number;
  client_name?: string;
}

interface GuestFormState {
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
}

interface GuestFormErrors {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
}

const emptyGuestForm: GuestFormState = {
  name: '',
  email: '',
  phone: '',
  address: '',
  notes: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const { items, updateQuantity, removeItem, clearCart, totalItems, totalPrice } = useCart();
  const { user, profile } = useAuth();
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [confirmedOrders, setConfirmedOrders] = useState<ConfirmedOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guestForm, setGuestForm] = useState<GuestFormState>(emptyGuestForm);
  const [guestErrors, setGuestErrors] = useState<GuestFormErrors>({});
  const [guestServerError, setGuestServerError] = useState<string | null>(null);

  const canCheckout = Boolean(user && profile);
  const companyCount = new Set(items.map((item) => item.client_id).filter(Boolean)).size;
  const multiCompanyNotice =
    companyCount > 1 ? `Se crearán ${companyCount} pedidos, uno por empresa.` : null;

  const openCheckout = () => {
    setError(null);
    setGuestServerError(null);
    setGuestErrors({});
    setConfirmedOrders([]);
    setShowCheckout(true);
  };

  const closeCheckout = () => {
    if (checkingOut) return;
    setShowCheckout(false);
    setError(null);
    setGuestServerError(null);
    setGuestErrors({});
    setConfirmedOrders([]);
  };

  const validateGuest = () => {
    const next: GuestFormErrors = {};
    const name = guestForm.name.trim();
    const email = guestForm.email.trim();
    const phone = guestForm.phone.trim();
    const address = guestForm.address.trim();

    if (name.length < 2) {
      next.name = 'Escribe tu nombre completo (mínimo 2 caracteres).';
    }
    if (!email) {
      next.email = 'El correo es obligatorio.';
    } else if (!EMAIL_PATTERN.test(email)) {
      next.email = 'Escribe un correo válido.';
    }
    if (phone.length > 30) {
      next.phone = 'El teléfono no puede superar 30 caracteres.';
    }
    if (address.length > 240) {
      next.address = 'La dirección no puede superar 240 caracteres.';
    }

    setGuestErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleGuestCheckout = async (event: React.FormEvent) => {
    event.preventDefault();
    setGuestServerError(null);

    if (!validateGuest()) {
      setGuestServerError('Revisa los datos marcados en el formulario.');
      return;
    }

    setCheckingOut(true);
    try {
      const results = await createGuestOrder(
        items.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
        })),
        {
          name: guestForm.name.trim(),
          email: guestForm.email.trim(),
          phone: guestForm.phone.trim() || undefined,
          address: guestForm.address.trim() || undefined,
          notes: guestForm.notes.trim() || undefined,
        }
      );

      if (!results || results.length === 0) {
        throw new Error('No se pudieron crear los pedidos.');
      }

      setConfirmedOrders(
        results.map((order) => ({
          id_order: order.id_order,
          order_number: order.order_number,
          total: order.total,
          client_name: order.client_name,
        }))
      );
      clearCart();
      setGuestForm(emptyGuestForm);
    } catch (err: any) {
      console.error(err);
      setGuestServerError(err?.message ?? 'Error al procesar la compra como invitado.');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleCheckout = async () => {
    setError(null);
    if (!user || !profile) {
      setError('No pudimos cargar tu perfil. Inicia sesión de nuevo.');
      return;
    }

    setCheckingOut(true);
    try {
      const results = await createOrder({
        items: items.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
        })),
      });

      if (!results || results.length === 0) {
        throw new Error('No se pudieron crear los pedidos.');
      }

      setConfirmedOrders(
        results.map((order) => ({
          id_order: order.id_order,
          order_number: order.order_number,
          total: order.total,
          client_name: order.client_name,
        }))
      );
      clearCart();
    } catch (err: any) {
      console.error(err);
      setError(err?.message ?? 'Error al procesar la compra.');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleClose = () => {
    setShowCheckout(false);
    setConfirmedOrders([]);
    setError(null);
    setGuestErrors({});
    setGuestServerError(null);
    onClose();
  };

  const guestErrorText = [
    guestErrors.name,
    guestErrors.email,
    guestErrors.phone,
    guestErrors.address,
    guestServerError,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-ink/40"
            onClick={handleClose}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Carrito de compras"
            className="relative z-10 ml-auto flex h-full w-full max-w-md flex-col bg-surface shadow-overlay overscroll-contain"
          >
            <div className="flex items-center justify-between border-b border-line p-4">
              <div className="flex items-center gap-2">
                <ShoppingBag size={20} className="text-brand-strong" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-ink">
                  Carrito ({totalItems})
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar carrito"
                className="rounded-lg p-2 text-ink transition-colors hover:bg-muted"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-ink-muted">
                <ShoppingBag size={48} className="mb-4 opacity-30" aria-hidden="true" />
                <p className="text-lg font-medium text-ink">Carrito vacío</p>
                <p className="text-sm text-ink-muted">Agrega productos desde la tienda</p>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 rounded-lg bg-muted p-3">
                      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-surface">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-ink-muted">
                            N/A
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                        <p className="text-sm font-medium tabular-nums text-ink">
                          {formatMoney(item.price)}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label={`Quitar una unidad de ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-surface"
                          >
                            <Minus size={14} aria-hidden="true" />
                          </button>
                          <span className="w-8 text-center text-sm font-medium tabular-nums text-ink">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label={`Agregar una unidad de ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-surface"
                          >
                            <Plus size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Eliminar ${item.name} del carrito`}
                        className="self-start rounded p-1 text-ink-muted transition-colors hover:text-danger"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 border-t border-line p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-ink-muted">Total</span>
                    <span className="text-xl font-semibold tabular-nums text-ink">
                      {formatMoney(totalPrice)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={clearCart} className="flex-1">
                      Vaciar
                    </Button>
                    <Button variant="primary" onClick={openCheckout} className="flex-1">
                      Pagar
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={showCheckout}
        onClose={closeCheckout}
        title="Confirmar compra"
        size="sm"
      >
        {confirmedOrders.length > 0 ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
              <ShoppingBag size={32} aria-hidden="true" />
            </div>
            <h3 className="mb-2 text-xl font-semibold text-ink">¡Compra realizada!</h3>

            <div className="mb-6 text-left">
              <p className="mb-2 text-sm font-medium text-ink">
                {user ? 'Pedidos creados' : 'Guarda tus números de pedido'}
              </p>
              <ul className="space-y-2">
                {confirmedOrders.map((order) => (
                  <li
                    key={order.id_order}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm"
                  >
                    {user ? (
                      <span className="font-medium text-ink">{order.order_number}</span>
                    ) : (
                      <a
                        href={`${withBase('/seguimiento')}?order=${encodeURIComponent(
                          order.order_number
                        )}`}
                        className="font-medium text-brand-strong underline-offset-2 hover:underline"
                      >
                        {order.order_number}
                      </a>
                    )}
                    {order.client_name && (
                      <span className="text-ink-muted">{order.client_name}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {user && (
              <p className="mb-6 text-sm text-ink-muted">
                Puedes hacer seguimiento desde la sección Pedidos.
              </p>
            )}

            <div className="flex flex-col justify-center gap-2 sm:flex-row">
              {user ? (
                <a
                  href={withBase('/orders')}
                  className="inline-flex items-center justify-center rounded-lg bg-action px-6 py-2 font-medium text-ink transition-colors hover:bg-action-hover hover:text-white"
                >
                  Ver pedidos
                </a>
              ) : (
                <a
                  href={`${withBase('/seguimiento')}?order=${encodeURIComponent(
                    confirmedOrders[0].order_number
                  )}`}
                  className="inline-flex items-center justify-center rounded-lg bg-action px-6 py-2 font-medium text-ink transition-colors hover:bg-action-hover hover:text-white"
                >
                  Consultar estado
                </a>
              )}
              {user ? (
                <Button variant="outline" onClick={handleClose}>
                  Cerrar
                </Button>
              ) : (
                <Button variant="primary" onClick={handleClose}>
                  Seguir comprando
                </Button>
              )}
            </div>
          </div>
        ) : !user ? (
          <form onSubmit={handleGuestCheckout} className="space-y-4" noValidate>
            <div aria-live="polite" className="sr-only">
              {guestErrorText}
            </div>

            {multiCompanyNotice && (
              <div className="rounded-lg border border-brand/20 bg-brand/10 p-3 text-sm text-ink">
                {multiCompanyNotice}
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm">
              <span className="text-ink-muted">Total</span>
              <span className="font-semibold tabular-nums text-ink">{formatMoney(totalPrice)}</span>
            </div>

            <Input
              label="Nombre completo"
              name="guest-name"
              value={guestForm.name}
              onChange={(event) => setGuestForm({ ...guestForm, name: event.target.value })}
              autoComplete="name"
              required
              error={guestErrors.name}
            />
            <Input
              label="Correo"
              name="guest-email"
              type="email"
              value={guestForm.email}
              onChange={(event) => setGuestForm({ ...guestForm, email: event.target.value })}
              autoComplete="email"
              spellCheck={false}
              required
              error={guestErrors.email}
            />
            <Input
              label="Teléfono (opcional)"
              name="guest-phone"
              type="tel"
              value={guestForm.phone}
              onChange={(event) => setGuestForm({ ...guestForm, phone: event.target.value })}
              autoComplete="tel"
              maxLength={30}
              error={guestErrors.phone}
            />
            <Input
              label="Dirección (opcional)"
              name="guest-address"
              value={guestForm.address}
              onChange={(event) => setGuestForm({ ...guestForm, address: event.target.value })}
              autoComplete="street-address"
              maxLength={240}
              error={guestErrors.address}
            />

            <div className="flex flex-col gap-2">
              <label htmlFor="guest-notes" className="text-sm font-medium text-ink">
                Notas (opcional)
              </label>
              <textarea
                id="guest-notes"
                value={guestForm.notes}
                onChange={(event) => setGuestForm({ ...guestForm, notes: event.target.value })}
                className="input-field min-h-[72px]"
                rows={3}
              />
            </div>

            {guestServerError && (
              <p role="alert" className="text-sm text-danger">
                {guestServerError}
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={closeCheckout} disabled={checkingOut} className="flex-1">
                Volver al carrito
              </Button>
              <Button type="submit" variant="primary" disabled={checkingOut} className="flex-1">
                {checkingOut ? (
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                      aria-hidden="true"
                    />
                    Procesando...
                  </span>
                ) : (
                  'Confirmar compra como invitado'
                )}
              </Button>
            </div>
          </form>
        ) : !canCheckout ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-warning/25 bg-warning/10 p-4 text-sm text-ink">
              <p className="mb-1 font-semibold">No pudimos cargar tu perfil</p>
              <p>Inicia sesión de nuevo para completar la compra.</p>
            </div>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <a
                href={withBase('/login')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-action px-6 py-2 font-medium text-ink transition-colors hover:bg-action-hover hover:text-white"
              >
                <LogIn size={18} aria-hidden="true" />
                Iniciar sesión
              </a>
              <Button variant="outline" onClick={handleClose} className="flex-1">
                Volver al carrito
              </Button>
            </div>
          </div>
        ) : (
          <>
            {multiCompanyNotice && (
              <div className="mb-4 rounded-lg border border-brand/20 bg-brand/10 p-3 text-sm text-ink">
                {multiCompanyNotice}
              </div>
            )}
            <p className="mb-4 text-sm text-ink-muted">Confirma los siguientes artículos:</p>
            <ul className="mb-6 space-y-2">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-sm">
                  <span className="text-ink-muted">
                    {item.name} <span className="text-ink-muted">x{item.quantity}</span>
                  </span>
                  <span className="font-medium tabular-nums text-ink">
                    {formatMoney(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mb-6 flex items-center justify-between border-t border-line pt-3">
              <span className="font-semibold text-ink">Total</span>
              <span className="text-xl font-semibold tabular-nums text-ink">
                {formatMoney(totalPrice)}
              </span>
            </div>
            {error && (
              <p role="alert" className="mb-4 text-sm text-danger">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowCheckout(false)}
                disabled={checkingOut}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                variant="primary"
                onClick={handleCheckout}
                disabled={checkingOut}
                className="flex-1"
              >
                {checkingOut ? (
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                      aria-hidden="true"
                    />
                    Procesando...
                  </span>
                ) : (
                  'Confirmar compra'
                )}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
};
