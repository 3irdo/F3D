import React, { useRef, useState } from 'react';
import { CreditCard as Edit, Trash2, Package } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { TenantSelect } from './TenantSelect';
import { useAuth } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import {
  getProducts,
  createProduct,
  updateProduct,
  uploadProductImage,
  deleteProduct,
  deleteProductImage,
} from '../../lib/api/products';
import { getCategories } from '../../lib/api/categories';
import { notifyRole } from '../../lib/api/notifications';
import { formatMoney } from '../../lib/labels';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  stock: '',
  category_id: '',
  material: '',
};

export const InventoryManagement: React.FC = () => {
  const { profile } = useAuth();
  const scope = useTenantScope();

  const { data: products, isLoading, error, reload } = useData<any[]>(
    async () => {
      if (!profile || scope.loading || !scope.clientId) return [];
      return (await getProducts(scope.clientId)) ?? [];
    },
    [profile?.id, scope.clientId, scope.loading]
  );

  const { data: categories } = useData<any[]>(
    async () => {
      if (!profile || scope.loading || !scope.clientId) return [];
      return (await getCategories(scope.clientId)) ?? [];
    },
    [profile?.id, scope.clientId, scope.loading]
  );

  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const categoryMap = new Map((categories ?? []).map((category: any) => [category.id_category, category.name]));

  const isStorageImage = (url?: string | null) =>
    Boolean(url && url.includes('/storage/v1/object/public/products/'));

  const resetForm = () => {
    setForm(emptyForm);
    setImageFile(null);
    setFormError(null);
    setUploadNotice(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const openCreate = () => {
    setEditingProduct(null);
    resetForm();
    setShowModal(true);
  };

  const openEdit = (product: any) => {
    setEditingProduct(product);
    setForm({
      name: product.name ?? '',
      description: product.description ?? '',
      price: product.price?.toString() ?? '',
      stock: product.stock?.toString() ?? '',
      category_id: product.category_id ?? '',
      material: product.material ?? '',
    });
    setImageFile(null);
    setFormError(null);
    setUploadNotice(null);
    if (fileRef.current) fileRef.current.value = '';
    setShowModal(true);
  };

  const validateForm = () => {
    if (!form.name.trim()) return 'El nombre es obligatorio.';
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) return 'El precio debe ser un número positivo.';
    const stock = Number(form.stock);
    if (!Number.isInteger(stock) || stock < 0) return 'El stock debe ser un entero mayor o igual a cero.';
    return null;
  };

  const notifyLowStock = (name: string, stock: number, clientId: string) => {
    if (stock > 5) return;
    notifyRole(clientId, 'ADMIN', {
      title: 'Alerta de stock bajo',
      message: `"${name}" tiene solo ${stock} unidades disponibles.`,
      type: 'warning',
      link: '/admin',
    }).catch(console.error);
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scope.clientId) {
      setFormError('Selecciona una empresa antes de crear productos.');
      return;
    }
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError(null);
    setUploadNotice(null);
    try {
      const product = await createProduct(
        {
          name: form.name.trim(),
          price: Number(form.price),
          stock: Number(form.stock),
          description: form.description || undefined,
          category_id: form.category_id || null,
          material: form.material.trim() || null,
        },
        scope.clientId
      );

      if (imageFile && product) {
        try {
          const imageUrl = await uploadProductImage(imageFile, product.id_product, scope.clientId);
          await updateProduct(product.id_product, { image_url: imageUrl }, scope.clientId);
        } catch (err) {
          console.error(err);
          setUploadNotice('Producto creado, pero la imagen no se pudo subir.');
        }
      }

      notifyLowStock(form.name.trim(), Number(form.stock), scope.clientId);
      resetForm();
      setShowModal(false);
      await reload();
    } catch (err: any) {
      console.error(err);
      setFormError(err?.message ?? 'No se pudo crear el producto.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scope.clientId || !editingProduct) {
      setFormError('Selecciona una empresa antes de editar productos.');
      return;
    }
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError(null);
    setUploadNotice(null);
    try {
      const updates: any = {
        name: form.name.trim(),
        price: Number(form.price),
        stock: Number(form.stock),
        description: form.description || undefined,
        category_id: form.category_id || null,
        material: form.material.trim() || null,
      };

      if (imageFile) {
        const imageUrl = await uploadProductImage(imageFile, editingProduct.id_product, scope.clientId);
        updates.image_url = imageUrl;
        if (isStorageImage(editingProduct.image_url)) {
          deleteProductImage(editingProduct.image_url).catch(() => {});
        }
      }

      await updateProduct(editingProduct.id_product, updates, scope.clientId);
      notifyLowStock(form.name.trim(), Number(form.stock), scope.clientId);

      resetForm();
      setEditingProduct(null);
      setShowModal(false);
      await reload();
    } catch (err: any) {
      console.error(err);
      setFormError(err?.message ?? 'No se pudo actualizar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: any) => {
    if (!scope.clientId) return;
    if (!window.confirm(`¿Eliminar "${product.name}"?`)) return;
    setActionError(null);
    setDeleting(product.id_product);
    try {
      // Primero la fila: si falla por FK, la imagen de Storage no se toca.
      await deleteProduct(product.id_product, scope.clientId);

      if (isStorageImage(product.image_url)) {
        try {
          await deleteProductImage(product.image_url);
        } catch (imageErr) {
          console.error(imageErr);
          setActionError('Producto eliminado, pero la imagen no se pudo borrar del almacenamiento.');
        }
      }

      await reload();
    } catch (err: any) {
      console.error(err);
      setActionError(err?.message ?? 'No se pudo eliminar el producto.');
    } finally {
      setDeleting(null);
    }
  };

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />;
  if (scope.error) return <ErrorMessage message={scope.error} />;
  if (scope.loading || isLoading) return <LoadingSpinner message="Cargando inventario..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-primary-dark">Inventario</h2>
          <p className="text-sm text-text-secondary mt-1">Catálogo de productos de la empresa.</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <TenantSelect
            isF3D={scope.isF3D}
            clients={scope.clients}
            value={scope.clientId}
            onChange={scope.setClientId}
          />
          <Button
            variant="accent"
            onClick={openCreate}
            disabled={!scope.clientId}
            className="w-full sm:w-auto"
          >
            <span className="inline-flex items-center gap-2">
              <Package size={18} aria-hidden="true" />
              Nuevo producto
            </span>
          </Button>
        </div>
      </div>

      {!scope.clientId && (
        <div role="alert" className="bg-amber-50 text-amber-800 border border-amber-200 rounded-lg p-3 text-sm">
          {scope.isF3D
            ? 'Selecciona una empresa para gestionar su inventario.'
            : 'Tu perfil no tiene una empresa asignada.'}
        </div>
      )}

      {actionError && (
        <div role="alert" className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
          {actionError}
        </div>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <caption className="sr-only">Productos del inventario</caption>
            <thead>
              <tr className="border-b border-gray-200">
                <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Producto</th>
                <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Categoría</th>
                <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Material</th>
                <th scope="col" className="text-right py-4 px-4 font-semibold text-text-primary">Precio</th>
                <th scope="col" className="text-right py-4 px-4 font-semibold text-text-primary">Stock</th>
                <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Estado</th>
                <th scope="col" className="text-right py-4 px-4 font-semibold text-text-primary">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {(products ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-text-secondary">
                    No hay productos registrados.
                  </td>
                </tr>
              ) : (
                (products ?? []).map((product: any) => (
                  <tr key={product.id_product} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt=""
                            className="w-10 h-10 rounded object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center text-gray-400 text-xs">
                            N/A
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium">{product.name}</p>
                          <p className="text-sm text-text-secondary line-clamp-1">
                            {product.description ?? ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-sm text-text-secondary">
                      {categoryMap.get(product.category_id) ?? '—'}
                    </td>
                    <td className="py-4 px-4 text-sm text-text-secondary">
                      {product.material ?? '—'}
                    </td>
                    <td className="py-4 px-4 text-right font-semibold text-primary">
                      {formatMoney(product.price)}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className={`font-semibold ${product.stock < 10 ? 'text-red-500' : 'text-text-primary'}`}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          product.stock === 0
                            ? 'bg-red-500 text-white'
                            : product.stock < 10
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {product.stock === 0 ? 'Agotado' : product.stock < 10 ? 'Bajo stock' : 'Disponible'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          aria-label={`Editar ${product.name}`}
                          className="p-2 rounded-lg text-primary hover:bg-blue-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          disabled={deleting === product.id_product}
                          aria-label={`Eliminar ${product.name}`}
                          className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingProduct(null);
        }}
        title={editingProduct ? 'Editar producto' : 'Nuevo producto'}
        size="lg"
      >
        <form onSubmit={editingProduct ? handleUpdate : handleCreate} className="space-y-4">
          <Input
            label="Nombre"
            name="product-name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
            autoComplete="off"
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="product-description" className="text-sm font-medium text-text-primary">
              Descripción
            </label>
            <textarea
              id="product-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="input-field min-h-[80px]"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Precio (COP)"
              name="product-price"
              type="number"
              inputMode="decimal"
              min={0}
              step={1}
              value={form.price}
              onChange={(event) => setForm({ ...form, price: event.target.value })}
              required
            />
            <Input
              label="Stock"
              name="product-stock"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={form.stock}
              onChange={(event) => setForm({ ...form, stock: event.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="product-category" className="text-sm font-medium text-text-primary">
                Categoría
              </label>
              <select
                id="product-category"
                value={form.category_id}
                onChange={(event) => setForm({ ...form, category_id: event.target.value })}
                className="input-field"
              >
                <option value="">Sin categoría</option>
                {(categories ?? []).map((category: any) => (
                  <option key={category.id_category} value={category.id_category}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Material"
              name="product-material"
              placeholder="PLA, PETG…"
              value={form.material}
              onChange={(event) => setForm({ ...form, material: event.target.value })}
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="product-image" className="block text-sm font-medium text-text-primary mb-1">
              Imagen
            </label>
            <div className="flex items-center gap-3">
              {editingProduct?.image_url && (
                <img src={editingProduct.image_url} alt="" className="w-10 h-10 rounded object-cover" />
              )}
              <input
                ref={fileRef}
                id="product-image"
                type="file"
                accept="image/*"
                onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-accent-yellow file:text-primary-dark hover:file:bg-secondary cursor-pointer"
              />
            </div>
          </div>

          {uploadNotice && (
            <p className="text-sm text-amber-700 bg-amber-50 p-2 rounded" role="status">
              {uploadNotice}
            </p>
          )}
          {formError && (
            <p role="alert" className="text-sm text-red-600">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Guardando...' : editingProduct ? 'Actualizar producto' : 'Crear producto'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowModal(false);
                setEditingProduct(null);
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
