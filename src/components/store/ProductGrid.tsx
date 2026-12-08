import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingCart, Check, ArrowUpDown } from 'lucide-react';
import { Card } from '../ui/Card';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../hooks/useData';
import { getProducts } from '../../lib/api/products';
import { getClients } from '../../lib/api/clients';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';

type SortOption = 'default' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc';
type StockFilter = 'all' | 'in-stock' | 'out-of-stock';

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'default', label: 'Relevancia' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
  { value: 'name-asc', label: 'Nombre: A-Z' },
  { value: 'name-desc', label: 'Nombre: Z-A' },
];

const stockFilters: { value: StockFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'in-stock', label: 'Disponibles' },
  { value: 'out-of-stock', label: 'Agotados' },
];

export const ProductGrid: React.FC = () => {
  const { profile, isLoading: authLoading, hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);

  // ADMIN/CUSTOMER ven exclusivamente el catálogo de su tenant.
  // F3D y visitantes sin sesión ven el catálogo global con selector.
  const fixedTenantId = isF3D ? null : (profile?.client_id ?? null);
  const isGlobal = !authLoading && (isF3D || !fixedTenantId);

  const { addItem, items } = useCart();
  const [sort, setSort] = useState<SortOption>('default');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [clients, setClients] = useState<{ id_client: string; name: string }[]>([]);
  const [selectedClient, setSelectedClient] = useState('__all__');
  const [loadingClients, setLoadingClients] = useState(false);

  useEffect(() => {
    if (authLoading || !isGlobal) {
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
  }, [authLoading, isGlobal]);

  useEffect(() => {
    if (!isGlobal || selectedClient === '__all__' || clients.length === 0) return;
    if (!clients.some((client) => client.id_client === selectedClient)) {
      setSelectedClient('__all__');
    }
  }, [clients, isGlobal, selectedClient]);

  const showAll = !fixedTenantId && selectedClient === '__all__';
  const activeClient = fixedTenantId ?? (selectedClient === '__all__' ? null : selectedClient);

  const { data: products, isLoading, error } = useData(
    () => (authLoading ? Promise.resolve([]) : getProducts(activeClient)),
    [activeClient, authLoading]
  );

  const filtered = useMemo(() => {
    let list = [...(products ?? [])] as any[];

    if (stockFilter === 'in-stock') list = list.filter(p => p.stock > 0);
    else if (stockFilter === 'out-of-stock') list = list.filter(p => p.stock === 0);

    switch (sort) {
      case 'price-asc': list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      case 'name-asc': list.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'name-desc': list.sort((a, b) => b.name.localeCompare(a.name)); break;
    }

    return list;
  }, [products, sort, stockFilter]);

  const inCart = (id: string) => items.some(i => i.id === id);

  if (authLoading) return <LoadingSpinner message="Cargando catálogo..." />;
  if (isLoading) return <LoadingSpinner message="Cargando productos..." />;
  if (error) return <ErrorMessage message={error} />;

  const selectedClientName = clients.find(c => c.id_client === activeClient)?.name;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold text-primary-dark">
          {fixedTenantId
            ? 'Tienda de tu empresa'
            : showAll
              ? 'Todos los productos'
              : `Tienda ${selectedClientName ?? ''}`}
        </h2>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:gap-3">
          {isGlobal && (
            <select
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
              className="input-field text-sm py-1.5 pr-8 w-full sm:min-w-[180px]"
              aria-label="Empresa del catálogo"
              disabled={loadingClients}
            >
              <option value="__all__">Todas las empresas</option>
              {clients.map((c) => (
                <option key={c.id_client} value={c.id_client}>{c.name}</option>
              ))}
            </select>
          )}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <ArrowUpDown size={16} className="text-text-secondary shrink-0" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="input-field text-sm py-1.5 pr-8 w-full sm:w-auto"
              aria-label="Ordenar productos"
            >
              {sortOptions.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as StockFilter)}
            className="input-field text-sm py-1.5 pr-8 w-full sm:w-auto"
            aria-label="Filtrar por disponibilidad"
          >
            {stockFilters.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {filtered.length === 0 ? (
          <p className="text-text-secondary col-span-full text-center py-12">
            {stockFilter !== 'all' ? 'No hay productos que coincidan con el filtro.' : 'No hay productos disponibles.'}
          </p>
        ) : (
          filtered.map((product: any) => (
            <Card key={product.id_product} className="flex flex-col h-full border border-gray-100/50 group">
              <div className="relative aspect-square overflow-hidden bg-gray-100 flex items-center justify-center">
                {product.image_url ? (
                  <img src={product.image_url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="text-gray-400 font-medium">Sin imagen</div>
                )}
              </div>
              <div className="p-4 flex flex-col flex-1">
                <div>
                  <h3 className="text-lg font-bold text-primary-dark leading-tight mb-1 line-clamp-1">
                    {product.name}
                  </h3>
                  <p className="text-sm text-text-secondary line-clamp-2 mb-2">
                    {product.description}
                  </p>
                </div>
                <div className="mt-auto pt-3 border-t border-gray-100 flex items-end justify-between">
                  <div>
                    <span className="block text-xl font-black text-primary">
                      ${product.price.toLocaleString()}
                    </span>
                    <span className={`text-xs font-medium ${product.stock > 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {product.stock > 0 ? `Stock: ${product.stock}` : 'Agotado'}
                    </span>
                  </div>
                  <button
                    disabled={product.stock === 0}
                    onClick={() => addItem({
                      id: product.id_product,
                      name: product.name,
                      price: product.price,
                      image_url: product.image_url ?? '',
                    })}
                    aria-label={`Agregar ${product.name} al carrito`}
                    className={`w-10 h-10 rounded-full shadow-sm transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed ${
                      inCart(product.id_product)
                        ? 'bg-primary text-white hover:bg-primary-light'
                        : 'bg-accent-yellow hover:bg-secondary text-primary-dark'
                    }`}
                  >
                    {inCart(product.id_product) ? <Check size={18} /> : <ShoppingCart size={18} />}
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
