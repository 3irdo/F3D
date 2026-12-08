import React from 'react';
import { ArrowLeft, Check, ShoppingCart } from 'lucide-react';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { useCart } from '../../context/CartContext';
import { formatMoney } from '../../lib/labels';

interface ProductDetailProps {
  product: any;
  categoryName?: string;
  onBack: () => void;
}

const DIMENSION_LABELS: Record<string, string> = {
  ancho: 'Ancho',
  width: 'Ancho',
  width_cm: 'Ancho',
  alto: 'Alto',
  height: 'Alto',
  height_cm: 'Alto',
  profundidad: 'Profundidad',
  depth: 'Profundidad',
  depth_cm: 'Profundidad',
};

const DIMENSION_UNITS: Record<string, string> = {
  width_cm: 'cm',
  height_cm: 'cm',
  depth_cm: 'cm',
};

const DIMENSION_ORDER = [
  'ancho',
  'width',
  'width_cm',
  'alto',
  'height',
  'height_cm',
  'profundidad',
  'depth',
  'depth_cm',
];

function formatDimensions(value: unknown): string | null {
  if (value == null) return null;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || null;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (Array.isArray(value)) {
    const parts = value
      .map((item) => (typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item)))
      .filter(Boolean);
    return parts.length > 0 ? parts.join(' × ') : null;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return null;
    return entries
      .sort(([a], [b]) => {
        const aIndex = DIMENSION_ORDER.indexOf(a.toLowerCase());
        const bIndex = DIMENSION_ORDER.indexOf(b.toLowerCase());
        return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
      })
      .map(([key, raw]) => {
        const keyLower = key.toLowerCase();
        const label = DIMENSION_LABELS[keyLower] ?? key;
        const unit = DIMENSION_UNITS[keyLower];
        const text =
          raw == null
            ? ''
            : typeof raw === 'object'
              ? JSON.stringify(raw)
              : String(raw);
        return text ? `${label}: ${text}${unit ? ` ${unit}` : ''}` : label;
      })
      .join(' · ');
  }

  return null;
}

export const ProductDetail: React.FC<ProductDetailProps> = ({ product, categoryName, onBack }) => {
  const { addItem, items } = useCart();

  const inStock = Number(product.stock ?? 0) > 0;
  const inCart = items.some((item) => item.id === product.id_product);

  const material = typeof product.material === 'string' ? product.material.trim() : '';
  const dimensions = formatDimensions(product.dimensions);
  const printTime =
    product.print_time_hours != null && product.print_time_hours !== ''
      ? `${product.print_time_hours} h`
      : null;
  const sku = typeof product.sku === 'string' ? product.sku.trim() : '';

  const handleAdd = () => {
    addItem({
      id: product.id_product,
      name: product.name,
      price: product.price,
      image_url: product.image_url ?? '',
    });
  };

  const details: { label: string; value: React.ReactNode }[] = [];
  if (material) details.push({ label: 'Material', value: material });
  if (dimensions) details.push({ label: 'Dimensiones', value: dimensions });
  if (printTime) details.push({ label: 'Tiempo de impresión', value: printTime });
  details.push({
    label: 'Disponibilidad',
    value: (
      <StatusBadge tone={inStock ? 'success' : 'danger'}>
        {inStock ? `Disponible · ${product.stock}` : 'Agotado'}
      </StatusBadge>
    ),
  });
  if (sku) details.push({ label: 'SKU', value: sku });

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Volver al catálogo
      </button>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="aspect-square overflow-hidden rounded-xl border border-line bg-muted">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-contain p-8"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-ink-muted">
              Sin imagen
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div>
            {categoryName && (
              <p className="text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                {categoryName}
              </p>
            )}
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">
              {product.name}
            </h1>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-ink">
              {formatMoney(product.price)}
            </p>
          </div>

          {product.description && (
            <p className="text-base leading-relaxed text-ink-muted">{product.description}</p>
          )}

          <dl className="divide-y divide-line border-y border-line">
            {details.map((detail) => (
              <div key={detail.label} className="flex items-center justify-between gap-4 py-3">
                <dt className="text-sm text-ink-muted">{detail.label}</dt>
                <dd className="text-right text-sm font-medium text-ink">{detail.value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              variant="primary"
              onClick={handleAdd}
              disabled={!inStock}
              ariaLabel={
                inCart
                  ? `${product.name} ya está en el carrito`
                  : `Agregar ${product.name} al carrito`
              }
              className="w-full sm:w-auto"
            >
              {inCart ? (
                <Check size={18} aria-hidden="true" />
              ) : (
                <ShoppingCart size={18} aria-hidden="true" />
              )}
              <span className="ml-2">{inCart ? 'Agregado al carrito' : 'Agregar al carrito'}</span>
            </Button>
            {product.is_customizable && (
              <p className="text-xs text-ink-muted">Personalizable</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
