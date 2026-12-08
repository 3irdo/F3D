import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, ShoppingCart, Check, Package } from 'lucide-react';
import { PageHeader } from '../ui/PageHeader';
import { EmptyState } from '../ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../hooks/useData';
import { getProducts } from '../../lib/api/products';
import { getCategories } from '../../lib/api/categories';
import { getClients } from '../../lib/api/clients';
import { formatMoney } from '../../lib/labels';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';

type SortOption = 'default' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc';
type StockFilter = 'all' | 'in-stock' | 'out-of-stock';

interface ProductGridProps {
  onSelectProduct?: (product: any, categoryName?: string) => void;
}

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'default', label: 'Relevancia' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
  { value: 'name-asc', label: 'Nombre: A-Z' },
  { value: 'name-desc', label: 'Nombre: Z-A' },
];

const stockFilters: { value: StockFilter; label: string }[] = [
  { value: 'all', label: 'Toda la disponibilidad' },
  { value: 'in-stock', label: 'Disponibles' },
  { value: 'out-of-stock', label: 'Agotados' },
];

export const ProductGrid: React.FC<ProductGridProps> = ({ onSelectProduct }) => {
  const { profile, isLoading: authLoading } = useAuth();
  const initialSelection = useRef(false);

  const { addItem, items } = useCart();
  const [sort, setSort] = useState<SortOption>('default');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('__all__');
  const [clients, setClients] = useState<{ id_client: string; name: string }[]>([]);
  const [selectedClient, setSelectedClient] = useState(profile?.client_id ?? '__all__');
  const [loadingClients, setLoadingClients] = useState(false);

  // Catálogo multitenant: todos pueden consultar cualquier empresa.
  // Por defecto se abre la empresa del perfil (si existe).
  useEffect(() => {
    if (authLoading) {
      setClients([]);
      setLoadingClients(false);
      return;
    }

    let cancelled = false;
    setLoadingClients(true);
    getClients()
      .then((data) => {
        if (cancelled) return;
        setClients(data ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(err);
        setClients([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingClients(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading]);

  useEffect(() => {
    if (authLoading || initialSelection.current) return;
    initialSelection.current = true;
    setSelectedClient(profile?.client_id ?? '__all__');
  }, [authLoading, profile?.client_id]);

  useEffect(() => {
    if (selectedClient === '__all__' || clients.length === 0) return;
    if (!clients.some((client) => client.id_client === selectedClient)) {
      setSelectedClient('__all__');
    }
  }, [clients, selectedClient]);

  const activeClient = selectedClient === '__all__' ? null : selectedClient;

  // Al cambiar de empresa, el filtro de categoría deja de ser válido.
  useEffect(() => {
    setCategoryFilter('__all__');
  }, [activeClient]);

  const { data: products, isLoading, error } = useData(
    () => (authLoading ? Promise.resolve([]) : getProducts(activeClient)),
    [activeClient, authLoading]
  );

  const { data: categories } = useData(
    () => (authLoading ? Promise.resolve([]) : getCategories(activeClient)),
    [activeClient, authLoading]
  );

  const categoryList = (categories ?? []) as any[];

  const filtered = useMemo(() => {
    let list = [...(products ?? [])] as any[];

    const term = search.trim().toLowerCase();
    if (term) {
      list = list.filter(
        (product) =>
          (product.name ?? '').toLowerCase().includes(term) ||
          (product.description ?? '').toLowerCase().includes(term)
      );
    }

    if (categoryFilter !== '__all__') {
      list = list.filter((product) => product.category_id === categoryFilter);
    }

    if (stockFilter === 'in-stock') list = list.filter((p) => Number(p.stock ?? 0) > 0);
    else if (stockFilter === 'out-of-stock') list = list.filter((p) => Number(p.stock ?? 0) === 0);

    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case 'price-desc':
        list.sort((a, b) => Number(b.price) - Number(a.price));
        break;
      case 'name-asc':
        list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
        break;
      case 'name-desc':
        list.sort((a, b) => String(b.name).localeCompare(String(a.name)));
        break;
    }

    return list;
  }, [products, search, categoryFilter, stockFilter, sort]);

  const inCart = (id: string) => items.some((item) => item.id === id);
  const categoryNameFor = (product: any) =>
    categoryList.find((category: any) => category.id_category === product.category_id)?.name as
      | string
      | undefined;
  const clientNameFor = (product: any) =>
    clients.find((client) => client.id_client === product.client_id)?.name;

  if (authLoading) return <LoadingSpinner message="Cargando catálogo..." />;
  if (isLoading) return <LoadingSpinner message="Cargando productos..." />;
  if (error) return <ErrorMessage message={error} />;

  const selectedClientName = clients.find((client) => client.id_client === activeClient)?.name;
  const title =
    selectedClient === '__all__'
      ? 'Todos los productos'
      : `Tienda ${selectedClientName ?? ''}`.trim();
  const isGlobalCatalog = selectedClient === '__all__';

  const hasAnyProducts = (products ?? []).length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catálogo"
        title={title}
        description={`${filtered.length} ${filtered.length === 1 ? 'producto' : 'productos'} en el catálogo`}
        actions={
          <select
            value={selectedClient}
            onChange={(e) => setSelectedClient(e.target.value)}
            className="input-field w-full text-sm sm:min-w-[200px]"
            aria-label="Empresa del catálogo"
            disabled={loadingClients}
          >
            <option value="__all__">Todas las empresas</option>
            {clients.map((client) => (
              <option key={client.id_client} value={client.id_client}>
                {client.name}
              </option>
            ))}
          </select>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar productos por nombre o descripción"
            placeholder="Buscar por nombre o descripción"
            className="input-field pl-9"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="input-field text-sm"
          aria-label="Filtrar por categoría"
        >
          <option value="__all__">Todas las categorías</option>
          {categoryList.map((category: any) => (
            <option key={category.id_category} value={category.id_category}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as StockFilter)}
          className="input-field text-sm"
          aria-label="Filtrar por disponibilidad"
        >
          {stockFilters.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className="input-field text-sm"
          aria-label="Ordenar productos"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={hasAnyProducts ? 'Sin resultados' : 'Catálogo vacío'}
          description={
            hasAnyProducts
              ? 'Ajusta la búsqueda o los filtros para ver más productos.'
              : 'Aún no hay productos disponibles en este catálogo.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product: any) => {
            const stock = Number(product.stock ?? 0);
            const available = stock > 0;
            const added = inCart(product.id_product);

            return (
              <article key={product.id_product} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onSelectProduct?.(product, categoryNameFor(product))}
                  aria-label={`Ver detalle de ${product.name}`}
                  className="aspect-square overflow-hidden rounded-xl bg-muted"
                >
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-contain p-6"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-sm text-ink-muted">
                      Sin imagen
                    </span>
                  )}
                </button>

                <div className="mt-4 flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectProduct?.(product, categoryNameFor(product))}
                      className="text-left text-base font-medium text-ink transition-colors hover:text-brand-strong"
                    >
                      {product.name}
                    </button>
                    <span className="whitespace-nowrap text-sm font-medium tabular-nums text-ink">
                      {formatMoney(product.price)}
                    </span>
                  </div>

                  {isGlobalCatalog && clientNameFor(product) && (
                    <span className="mt-1.5 inline-flex w-fit items-center rounded-md border border-line bg-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                      {clientNameFor(product)}
                    </span>
                  )}

                  {product.description && (
                    <p className="mt-1 text-sm text-ink-muted line-clamp-2">
                      {product.description}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        available ? 'text-ink-muted' : 'text-danger'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          available ? 'bg-success' : 'bg-danger'
                        }`}
                        aria-hidden="true"
                      />
                      {available ? `Disponible · ${stock}` : 'Agotado'}
                    </span>

                    <button
                      type="button"
                      disabled={!available}
                      onClick={() =>
                        addItem({
                          id: product.id_product,
                          name: product.name,
                          price: product.price,
                          image_url: product.image_url ?? '',
                          client_id: product.client_id,
                        })
                      }
                      aria-label={
                        added
                          ? `${product.name} ya está en el carrito`
                          : `Agregar ${product.name} al carrito`
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {added ? (
                        <Check size={16} aria-hidden="true" />
                      ) : (
                        <ShoppingCart size={16} aria-hidden="true" />
                      )}
                      <span>{added ? 'Agregado' : 'Agregar'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
