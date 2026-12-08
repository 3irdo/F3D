import React, { useEffect, useState } from 'react';
import { Link2, PackageSearch, Search } from 'lucide-react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';
import { trackOrder } from '../../lib/api/orders';
import type { TrackedOrder } from '../../lib/api/orders';
import { withBase } from '../../lib/withBase';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  formatDateTime,
  formatMoney,
} from '../../lib/labels';

const TIMELINE_STEPS = [
  'PENDING',
  'CONFIRMED',
  'IN_PRODUCTION',
  'READY',
  'SHIPPED',
  'DELIVERED',
] as const;

export const OrderTracking: React.FC = () => {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedOrder | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const order = params.get('order');
    if (order) setOrderNumber(order);
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!orderNumber.trim()) {
      setError('Escribe el número de pedido.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Escribe un correo válido.');
      return;
    }

    setIsLoading(true);
    try {
      const tracked = await trackOrder(orderNumber.trim(), email.trim());
      if (!tracked || !tracked.order_number) {
        setError('No encontramos un pedido con esos datos.');
        return;
      }
      setResult(tracked);
    } catch (err: any) {
      console.error(err);
      setError(
        err?.message ??
        'No encontramos un pedido con ese número y correo. Revisa los datos e inténtalo de nuevo.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const currentIndex = result
    ? TIMELINE_STEPS.indexOf(result.status as (typeof TIMELINE_STEPS)[number])
    : -1;
  const cancelled = result?.status === 'CANCELLED';

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Número de pedido"
              name="tracking-order"
              value={orderNumber}
              onChange={(event) => setOrderNumber(event.target.value)}
              placeholder="F3D-20261208-0001"
              autoComplete="off"
              spellCheck={false}
              required
            />
            <Input
              label="Correo del pedido"
              name="tracking-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="correo@ejemplo.com"
              autoComplete="email"
              spellCheck={false}
              required
            />
          </div>
          {error && (
            <p role="alert" aria-live="polite" className="text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden="true"
                />
                Buscando...
              </span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <Search size={16} aria-hidden="true" />
                Consultar estado
              </span>
            )}
          </Button>
        </form>
      </Card>

      <div aria-live="polite">
        {result && (
          <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-ink-muted">Pedido</p>
                <h2 className="text-xl font-semibold text-ink">{result.order_number}</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {result.client_name} · {formatDateTime(result.created_at)}
                </p>
              </div>
              <div className="sm:text-right">
                <StatusBadge tone={ORDER_STATUS_TONES[result.status] ?? 'neutral'}>
                  {ORDER_STATUS_LABELS[result.status] ?? result.status}
                </StatusBadge>
                <p className="mt-2 text-lg font-semibold tabular-nums text-ink">
                  {formatMoney(result.total)}
                </p>
              </div>
            </div>

            <div className="py-5">
              <h3 className="mb-4 text-sm font-semibold text-ink">Estado del pedido</h3>
              {cancelled ? (
                <p className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
                  Este pedido fue cancelado.
                </p>
              ) : (
                <ol className="space-y-0">
                  {TIMELINE_STEPS.map((step, index) => {
                    const done = currentIndex >= 0 && index < currentIndex;
                    const current = currentIndex === index;
                    return (
                      <li key={step} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span
                            className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-semibold ${
                              current
                                ? 'border-brand bg-brand text-white'
                                : done
                                  ? 'border-success bg-success text-white'
                                  : 'border-line bg-surface text-ink-muted'
                            }`}
                            aria-hidden="true"
                          >
                            {done ? '✓' : index + 1}
                          </span>
                          {index < TIMELINE_STEPS.length - 1 && (
                            <span
                              className={`my-1 h-6 w-px ${done ? 'bg-success/50' : 'bg-line'}`}
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <p
                          className={`pb-2 text-sm ${
                            current
                              ? 'font-semibold text-ink'
                              : done
                                ? 'text-ink'
                                : 'text-ink-muted'
                          }`}
                        >
                          {ORDER_STATUS_LABELS[step] ?? step}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="border-t border-line pt-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                <PackageSearch size={16} aria-hidden="true" />
                Ítems
              </h3>
              <ul className="space-y-2">
                {result.items.map((item, index) => (
                  <li
                    key={`${item.name}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm"
                  >
                    <span className="text-ink">
                      {item.name} <span className="text-ink-muted">× {item.quantity}</span>
                    </span>
                    <span className="font-medium tabular-nums text-ink">
                      {formatMoney(item.subtotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        )}
      </div>

      {!result && (
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Link2 size={18} className="mt-0.5 text-ink-muted" aria-hidden="true" />
            <div>
              <p className="text-sm text-ink">
                Usa el número de pedido y el correo con el que compraste.
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Si compraste como invitado, también puedes consultar el estado con esos datos.
              </p>
            </div>
          </div>
        </Card>
      )}

      <a
        href={withBase('/store')}
        className="inline-flex text-sm font-medium text-brand-strong hover:underline"
      >
        Volver a la tienda
      </a>
    </div>
  );
};
