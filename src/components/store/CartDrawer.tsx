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

  const handleCheckout = async () => {
    setError(null);
    if (!user || !profile?.client_id || !profile?.id) {
      setError('Inicia sesión con una cuenta de empresa para completar la compra.');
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
            className="absolute inset-0 bg-black/40"
            onClick={handleClose}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Carrito de compras"
            className="ml-auto w-full max-w-md bg-white shadow-2xl flex flex-col h-full relative z-10 overscroll-contain"
          >
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-2">
                <ShoppingBag size={20} className="text-primary" aria-hidden="true" />
                <h2 className="text-lg font-bold text-primary-dark">
                  Carrito ({totalItems})
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar carrito"
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X size={20} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-text-secondary p-8">
                <ShoppingBag size={48} className="mb-4 opacity-30" aria-hidden="true" />
                <p className="text-lg font-medium">Carrito vacío</p>
                <p className="text-sm">Agrega productos desde la tienda</p>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 bg-gray-50 rounded-lg p-3">
                      <div className="w-16 h-16 rounded-lg bg-gray-200 flex-shrink-0 overflow-hidden">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">N/A</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-primary-dark text-sm truncate">{item.name}</p>
                        <p className="text-primary font-bold text-sm">{formatMoney(item.price)}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label={`Quitar una unidad de ${item.name}`}
                            className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-8 text-center text-sm font-medium" aria-label={`Cantidad de ${item.name}`}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label={`Agregar una unidad de ${item.name}`}
                            className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Eliminar ${item.name} del carrito`}
                        className="p-1 hover:text-red-500 transition-colors self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 rounded"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="border-t p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-text-secondary">Total</span>
                    <span className="text-xl font-black text-primary">{formatMoney(totalPrice)}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={clearCart} className="flex-1">
                      Vaciar
                    </Button>
                    <Button
                      variant="accent"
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
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingBag size={32} className="text-green-600" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-bold text-primary-dark mb-2">¡Compra realizada!</h3>
            <p className="text-text-secondary mb-2">
              {orderNumber ? `Tu pedido ${orderNumber} fue registrado.` : 'Tu pedido fue registrado exitosamente.'}
            </p>
            <p className="text-sm text-text-secondary mb-6">Puedes hacer seguimiento desde la sección Pedidos.</p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <a
                href={withBase('/orders')}
                className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-2 font-semibold text-white hover:bg-primary-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow"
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
            <div className="bg-amber-50 text-amber-800 border border-amber-200 rounded-lg p-4 text-sm">
              <p className="font-semibold mb-1">Necesitas una cuenta de empresa</p>
              <p>
                {user
                  ? 'Tu perfil no tiene una empresa asignada. Un administrador debe asignarte a una tienda.'
                  : 'Inicia sesión para completar la compra.'}
              </p>
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <a
                href={withBase('/login')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2 font-semibold text-white hover:bg-primary-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow"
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
            <p className="text-text-secondary mb-4">Confirma los siguientes artículos:</p>
            <ul className="space-y-2 mb-6">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-sm">
                  <span className="text-text-secondary">
                    {item.name} <span className="text-gray-400">x{item.quantity}</span>
                  </span>
                  <span className="font-medium">{formatMoney(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-between items-center border-t pt-3 mb-6">
              <span className="font-bold text-primary-dark">Total</span>
              <span className="text-xl font-black text-primary">{formatMoney(totalPrice)}</span>
            </div>
            {error && (
              <p role="alert" className="text-red-500 text-sm mb-4">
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
              <Button variant="accent" onClick={handleCheckout} disabled={checkingOut} className="flex-1">
                {checkingOut ? 'Procesando...' : 'Confirmar compra'}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
};
