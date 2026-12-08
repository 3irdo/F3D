import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, LogIn } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { createOrder } from '../../lib/api/orders';
import { withBase } from '../../lib/withBase';
import { formatMoney } from '../../lib/labels';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const { items, updateQuantity, removeItem, clearCart, totalItems, totalPrice } = useCart();
  const { user, profile } = useAuth();
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutDone, setCheckoutDone] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canCheckout = Boolean(user && profile?.client_id && profile?.id);
  const foreignItems = profile?.client_id
    ? items.filter((item) => item.client_id && item.client_id !== profile.client_id)
    : [];
  const mismatchMessage =
    foreignItems.length > 0
      ? `Tu carrito incluye productos de otra empresa (${foreignItems
          .map((item) => item.name)
          .join(', ')}). Elimínalos para comprar en tu tienda.`
      : null;

  const handleCheckout = async () => {
    setError(null);
    if (!user || !profile?.client_id || !profile?.id) {
      setError('Inicia sesión con una cuenta de empresa para completar la compra.');
      return;
    }
    if (mismatchMessage) {
      setError(mismatchMessage);
      return;
    }

    setCheckingOut(true);
    try {
      const order = await createOrder({
        client_id: profile.client_id,
        customer_id: profile.id,
        items: items.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
          unit_price: item.price,
        })),
      });
      clearCart();
      setOrderNumber(order.order_number ?? null);
      setCheckoutDone(true);
    } catch (err: any) {
      console.error(err);
      setError(err?.message ?? 'Error al procesar la compra.');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleClose = () => {
    setShowCheckout(false);
    setCheckoutDone(false);
    setOrderNumber(null);
    setError(null);
    onClose();
  };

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
                    <Button
                      variant="primary"
                      onClick={() => {
                        setError(null);
                        setShowCheckout(true);
                      }}
                      className="flex-1"
                    >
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
        onClose={() => !checkingOut && setShowCheckout(false)}
        title="Confirmar compra"
        size="sm"
      >
        {checkoutDone ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
              <ShoppingBag size={32} aria-hidden="true" />
            </div>
            <h3 className="mb-2 text-xl font-semibold text-ink">¡Compra realizada!</h3>
            <p className="mb-2 text-sm text-ink-muted">
              {orderNumber
                ? `Tu pedido ${orderNumber} fue registrado.`
                : 'Tu pedido fue registrado exitosamente.'}
            </p>
            <p className="mb-6 text-sm text-ink-muted">
              Puedes hacer seguimiento desde la sección Pedidos.
            </p>
            <div className="flex flex-col justify-center gap-2 sm:flex-row">
              <a
                href={withBase('/orders')}
                className="inline-flex items-center justify-center rounded-lg bg-action px-6 py-2 font-medium text-ink transition-colors hover:bg-action-hover hover:text-white"
              >
                Ver pedidos
              </a>
              <Button variant="outline" onClick={handleClose}>
                Cerrar
              </Button>
            </div>
          </div>
        ) : !canCheckout ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-warning/25 bg-warning/10 p-4 text-sm text-ink">
              <p className="mb-1 font-semibold">Necesitas una cuenta de empresa</p>
              <p>
                {user
                  ? 'Tu perfil no tiene una empresa asignada. Un administrador debe asignarte a una tienda.'
                  : 'Inicia sesión para completar la compra.'}
              </p>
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
            {mismatchMessage && (
              <div role="alert" className="mb-4 rounded-lg border border-danger/25 bg-danger/10 p-3 text-sm text-danger">
                {mismatchMessage}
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
            {error && !mismatchMessage && (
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
                {checkingOut ? 'Procesando...' : 'Confirmar compra'}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
};
