import React, { useState } from 'react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { StatusBadge } from '../ui/StatusBadge';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { TenantSelect } from './TenantSelect';
import { useAuth } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../../lib/api/categories';

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
}

const emptyForm: CategoryForm = {
  name: '',
  slug: '',
  description: '',
  is_active: true,
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export const CategoryManager: React.FC = () => {
  const { profile } = useAuth();
  const scope = useTenantScope();

  const { data: categories, isLoading, error, reload } = useData<any[]>(
    async () => {
      if (!profile || scope.loading || !scope.clientId) return [];
      return (await getCategories(scope.clientId)) ?? [];
    },
    [profile?.id, scope.clientId, scope.loading]
  );

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingCategory(null);
    setForm(emptyForm);
    setSlugTouched(false);
    setFormError(null);
    setActionError(null);
    setShowModal(true);
  };

  const openEdit = (category: any) => {
    setEditingCategory(category);
    setForm({
      name: category.name ?? '',
      slug: category.slug ?? '',
      description: category.description ?? '',
      is_active: category.is_active !== false,
    });
    setSlugTouched(true);
    setFormError(null);
    setActionError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCategory(null);
    setFormError(null);
  };

  const handleNameChange = (value: string) => {
    setForm((current) => ({
      ...current,
      name: value,
      slug: !editingCategory && !slugTouched ? slugify(value) : current.slug,
    }));
  };

  const validate = () => {
    if (!form.name.trim()) return 'El nombre es obligatorio.';
    if (!form.slug.trim()) return 'El slug es obligatorio.';
    if (!SLUG.test(form.slug.trim())) {
      return 'El slug solo admite minúsculas, números y guiones (ej: decoracion).';
    }
    return null;
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scope.clientId) {
      setFormError('Selecciona una empresa antes de crear categorías.');
      return;
    }
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || undefined,
        is_active: form.is_active,
      };

      if (editingCategory) {
        await updateCategory(editingCategory.id_category, payload, scope.clientId);
      } else {
        await createCategory(payload, scope.clientId);
      }

      closeModal();
      await reload();
    } catch (err: any) {
      console.error(err);
      const duplicated = err?.code === '23505';
      setFormError(
        duplicated
          ? 'Ya existe una categoría con ese slug en esta empresa.'
          : err?.message ?? 'No se pudo guardar la categoría.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category: any) => {
    if (!scope.clientId) return;
    if (!window.confirm(`¿Eliminar la categoría "${category.name}"?`)) return;

    setActionError(null);
    setDeleting(category.id_category);
    try {
      await deleteCategory(category.id_category, scope.clientId);
      await reload();
    } catch (err: any) {
      console.error(err);
      const inUse =
        err?.code === '23503' ||
        /foreign key|violates|referencia/i.test(String(err?.message ?? ''));
      setActionError(
        inUse
          ? 'No se puede eliminar: hay productos asociados a esta categoría.'
          : err?.message ?? 'No se pudo eliminar la categoría.'
      );
    } finally {
      setDeleting(null);
    }
  };

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />;
  if (scope.error) return <ErrorMessage message={scope.error} />;
  if (scope.loading || isLoading) return <LoadingSpinner message="Cargando categorías..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-ink">Categorías</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Organiza el catálogo de la empresa en categorías.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <TenantSelect
            isF3D={scope.isF3D}
            clients={scope.clients}
            value={scope.clientId}
            onChange={scope.setClientId}
          />
          <Button
            variant="primary"
            onClick={openCreate}
            disabled={!scope.clientId}
            className="w-full sm:w-auto"
          >
            <span className="inline-flex items-center gap-2">
              <Plus size={18} aria-hidden="true" />
              Nueva categoría
            </span>
          </Button>
        </div>
      </div>

      {!scope.clientId && (
        <div role="alert" className="rounded-lg border border-warning/25 bg-warning/10 p-3 text-sm text-ink">
          {scope.isF3D
            ? 'Selecciona una empresa para gestionar sus categorías.'
            : 'Tu perfil no tiene una empresa asignada.'}
        </div>
      )}

      {actionError && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 p-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[720px]">
            <caption className="sr-only">Categorías de productos</caption>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Slug</th>
                <th scope="col">Descripción</th>
                <th scope="col">Estado</th>
                <th scope="col" className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {(categories ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-ink-muted">
                    No hay categorías registradas.
                  </td>
                </tr>
              ) : (
                (categories ?? []).map((category: any) => (
                  <tr key={category.id_category}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-muted text-ink-muted">
                          <Tags size={16} aria-hidden="true" />
                        </span>
                        <span className="font-medium text-ink">{category.name}</span>
                      </div>
                    </td>
                    <td className="text-sm text-ink-muted">{category.slug}</td>
                    <td className="max-w-xs text-sm text-ink-muted">
                      <span className="line-clamp-2">{category.description || '—'}</span>
                    </td>
                    <td>
                      <StatusBadge tone={category.is_active !== false ? 'success' : 'neutral'}>
                        {category.is_active !== false ? 'Activa' : 'Inactiva'}
                      </StatusBadge>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(category)}
                          aria-label={`Editar ${category.name}`}
                          className="rounded-lg p-2 text-brand-strong transition-colors hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(category)}
                          disabled={deleting === category.id_category}
                          aria-label={`Eliminar ${category.name}`}
                          className="rounded-lg p-2 text-danger transition-colors hover:bg-danger/10 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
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
        onClose={closeModal}
        title={editingCategory ? 'Editar categoría' : 'Nueva categoría'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Nombre"
            name="category-name"
            value={form.name}
            onChange={(event) => handleNameChange(event.target.value)}
            required
            autoComplete="off"
          />
          <Input
            label="Slug"
            name="category-slug"
            value={form.slug}
            onChange={(event) => {
              setSlugTouched(true);
              setForm({ ...form, slug: event.target.value });
            }}
            placeholder="mi-categoria"
            required
            autoComplete="off"
            spellCheck={false}
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="category-description" className="text-sm font-medium text-ink">
              Descripción
            </label>
            <textarea
              id="category-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="input-field min-h-[80px]"
              rows={3}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
              className="h-4 w-4 rounded border-line text-brand focus:ring-brand-strong"
            />
            Categoría activa
          </label>

          {formError && (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Guardando...' : editingCategory ? 'Guardar cambios' : 'Crear categoría'}
            </Button>
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancelar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
