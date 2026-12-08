import React, { useState } from 'react';
import { Pencil, Plus, Power, Building2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { StatusBadge } from '../ui/StatusBadge';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useData } from '../../hooks/useData';
import {
  getClients,
  createClient,
  updateClient,
} from '../../lib/api/clients';
import { getSubscriptions } from '../../lib/api/subscriptions';
import {
  SUBSCRIPTION_STATUS_LABELS,
  SUBSCRIPTION_STATUS_TONES,
} from '../../lib/labels';

interface TenantForm {
  name: string;
  slug: string;
  legal_name: string;
  description: string;
  contact_email: string;
  city: string;
  country: string;
  primary_color: string;
  secondary_color: string;
  website: string;
  allow_configurator: boolean;
  is_active: boolean;
}

const emptyForm: TenantForm = {
  name: '',
  slug: '',
  legal_name: '',
  description: '',
  contact_email: '',
  city: '',
  country: 'Colombia',
  primary_color: '#2880D8',
  secondary_color: '#0A2540',
  website: '',
  allow_configurator: true,
  is_active: true,
};

const HEX_COLOR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const TenantManagement: React.FC = () => {
  const { hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);

  const { data: clients, isLoading, error, reload } = useData<any[]>(
    async () => {
      if (!isF3D) return [];
      return (await getClients({ includeInactive: true })) ?? [];
    },
    [isF3D]
  );

  const { data: subscriptions } = useData<any[]>(
    async () => {
      if (!isF3D) return [];
      return (await getSubscriptions()) ?? [];
    },
    [isF3D]
  );

  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<any | null>(null);
  const [form, setForm] = useState<TenantForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const subscriptionByClient = new Map(
    (subscriptions ?? []).map((subscription: any) => [
      subscription.client_id,
      subscription,
    ])
  );

  const openCreate = () => {
    setEditingClient(null);
    setForm(emptyForm);
    setFormError(null);
    setActionError(null);
    setShowModal(true);
  };

  const openEdit = (client: any) => {
    setEditingClient(client);
    setForm({
      name: client.name ?? '',
      slug: client.slug ?? '',
      legal_name: client.legal_name ?? '',
      description: client.description ?? '',
      contact_email: client.contact_email ?? '',
      city: client.city ?? '',
      country: client.country ?? 'Colombia',
      primary_color: client.primary_color ?? '#2880D8',
      secondary_color: client.secondary_color ?? '#0A2540',
      website: client.website ?? '',
      allow_configurator: client.allow_configurator !== false,
      is_active: client.is_active !== false,
    });
    setFormError(null);
    setActionError(null);
    setShowModal(true);
  };

  const validate = () => {
    if (!form.name.trim()) return 'El nombre es obligatorio.';
    if (!form.slug.trim()) return 'El slug es obligatorio.';
    if (!SLUG.test(form.slug.trim())) {
      return 'El slug solo admite minúsculas, números y guiones (ej: mi-empresa).';
    }
    if (form.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email)) {
      return 'El correo de contacto no es válido.';
    }
    if (form.primary_color && !HEX_COLOR.test(form.primary_color)) {
      return 'El color principal debe ser un hexadecimal válido (ej: #2880D8).';
    }
    if (form.secondary_color && !HEX_COLOR.test(form.secondary_color)) {
      return 'El color secundario debe ser un hexadecimal válido (ej: #0A2540).';
    }
    return null;
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isF3D) return;
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    if (editingClient && editingClient.is_active !== false && form.is_active === false) {
      const confirmed = window.confirm(
        'Desactivar oculta la empresa y bloquea su acceso; no borra pedidos, productos ni documentos.\n\n' +
        `¿Desactivar "${form.name.trim()}"?`
      );
      if (!confirmed) return;
    }

    setSaving(true);
    setFormError(null);
    setActionError(null);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        legal_name: form.legal_name.trim() || undefined,
        description: form.description.trim() || undefined,
        contact_email: form.contact_email.trim() || undefined,
        city: form.city.trim() || undefined,
        country: form.country.trim() || undefined,
        primary_color: form.primary_color || undefined,
        secondary_color: form.secondary_color || undefined,
        website: form.website.trim() || undefined,
        allow_configurator: form.allow_configurator,
        is_active: form.is_active,
      };

      if (editingClient) {
        await updateClient(editingClient.id_client, payload);
      } else {
        await createClient(payload);
      }

      setShowModal(false);
      setEditingClient(null);
      await reload();
    } catch (err: any) {
      console.error(err);
      const duplicated = err?.code === '23505';
      setFormError(
        duplicated
          ? 'Ya existe una empresa con ese slug. Prueba con otro.'
          : err?.message ?? 'No se pudo guardar la empresa.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (client: any) => {
    if (!isF3D) return;
    const isActive = client.is_active !== false;

    if (isActive) {
      const confirmed = window.confirm(
        'Desactivar oculta la empresa y bloquea su acceso; no borra pedidos, productos ni documentos.\n\n' +
        `¿Desactivar "${client.name}"?`
      );
      if (!confirmed) return;
    }

    setActionError(null);
    setToggling(client.id_client);
    try {
      await updateClient(client.id_client, { is_active: !isActive });
      await reload();
    } catch (err: any) {
      console.error(err);
      setActionError(
        err?.message ??
        (isActive ? 'No se pudo desactivar la empresa.' : 'No se pudo activar la empresa.')
      );
    } finally {
      setToggling(null);
    }
  };

  if (!isF3D) return null;
  if (isLoading) return <LoadingSpinner message="Cargando empresas..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink">Empresas</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Tenants de la plataforma, su contacto y estado de suscripción.
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Desactivar oculta la empresa y bloquea su acceso; no borra pedidos, productos ni documentos.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate} className="w-full sm:w-auto">
          <span className="inline-flex items-center gap-2">
            <Plus size={18} aria-hidden="true" />
            Nueva empresa
          </span>
        </Button>
      </div>

      {actionError && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 p-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[900px]">
            <caption className="sr-only">Empresas de la plataforma</caption>
            <thead>
              <tr>
                <th scope="col">Empresa</th>
                <th scope="col">Contacto</th>
                <th scope="col">Ciudad</th>
                <th scope="col">Configurador</th>
                <th scope="col">Suscripción</th>
                <th scope="col">Estado</th>
                <th scope="col" className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {(clients ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-ink-muted">
                    No hay empresas registradas.
                  </td>
                </tr>
              ) : (
                (clients ?? []).map((client: any) => {
                  const subscription = subscriptionByClient.get(client.id_client);
                  const isActive = client.is_active !== false;
                  return (
                    <tr key={client.id_client}>
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="rounded-lg bg-brand/10 p-2 text-brand-strong" aria-hidden="true">
                            <Building2 size={18} />
                          </span>
                          <div>
                            <p className="font-medium text-ink">{client.name}</p>
                            <p className="text-xs text-ink-muted">/{client.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-sm text-ink-muted">
                        {client.contact_email ?? '—'}
                      </td>
                      <td className="text-sm text-ink-muted">{client.city ?? '—'}</td>
                      <td className="text-sm">
                        {client.allow_configurator ? (
                          <span className="text-success">Habilitado</span>
                        ) : (
                          <span className="text-ink-muted">Deshabilitado</span>
                        )}
                      </td>
                      <td>
                        {subscription ? (
                          <div className="flex flex-col gap-1">
                            <span className="text-sm font-medium text-ink">
                              {subscription.plans?.name ?? 'Plan'}
                            </span>
                            <StatusBadge
                              tone={SUBSCRIPTION_STATUS_TONES[subscription.status] ?? 'neutral'}
                              className="w-fit"
                            >
                              {SUBSCRIPTION_STATUS_LABELS[subscription.status] ?? subscription.status}
                            </StatusBadge>
                          </div>
                        ) : (
                          <span className="text-sm text-ink-muted">Sin suscripción</span>
                        )}
                      </td>
                      <td>
                        <StatusBadge tone={client.is_active !== false ? 'success' : 'neutral'}>
                          {client.is_active !== false ? 'Activa' : 'Inactiva'}
                        </StatusBadge>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(client)}
                            aria-label={`Editar ${client.name}`}
                            className="rounded-lg p-2 text-brand-strong transition-colors hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                          >
                            <Pencil size={18} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(client)}
                            disabled={toggling === client.id_client}
                            aria-label={`${isActive ? 'Desactivar' : 'Activar'} ${client.name}`}
                            title={isActive ? 'Desactivar empresa' : 'Activar empresa'}
                            className={`rounded-lg p-2 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 ${
                              isActive
                                ? 'text-warning hover:bg-warning/10 focus-visible:ring-warning'
                                : 'text-success hover:bg-success/10 focus-visible:ring-success'
                            }`}
                          >
                            <Power size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingClient(null);
        }}
        title={editingClient ? 'Editar empresa' : 'Nueva empresa'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nombre"
              name="tenant-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
              autoComplete="organization"
            />
            <Input
              label="Slug"
              name="tenant-slug"
              value={form.slug}
              onChange={(event) => setForm({ ...form, slug: event.target.value })}
              placeholder="mi-empresa"
              required
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          <Input
            label="Razón social"
            name="tenant-legal-name"
            value={form.legal_name}
            onChange={(event) => setForm({ ...form, legal_name: event.target.value })}
            autoComplete="organization"
          />

          <div className="flex flex-col gap-2">
            <label htmlFor="tenant-description" className="text-sm font-medium text-ink">
              Descripción
            </label>
            <textarea
              id="tenant-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="input-field min-h-[80px]"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Correo de contacto"
              name="tenant-contact-email"
              type="email"
              value={form.contact_email}
              onChange={(event) => setForm({ ...form, contact_email: event.target.value })}
              autoComplete="email"
            />
            <Input
              label="Sitio web"
              name="tenant-website"
              type="url"
              value={form.website}
              onChange={(event) => setForm({ ...form, website: event.target.value })}
              placeholder="https://"
              autoComplete="url"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Ciudad"
              name="tenant-city"
              value={form.city}
              onChange={(event) => setForm({ ...form, city: event.target.value })}
              autoComplete="address-level2"
            />
            <Input
              label="País"
              name="tenant-country"
              value={form.country}
              onChange={(event) => setForm({ ...form, country: event.target.value })}
              autoComplete="country-name"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="tenant-primary-color" className="text-sm font-medium text-ink">
                Color principal
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="tenant-primary-color"
                  type="color"
                  value={HEX_COLOR.test(form.primary_color) ? form.primary_color : '#2880D8'}
                  onChange={(event) => setForm({ ...form, primary_color: event.target.value })}
                  className="h-10 w-14 cursor-pointer rounded border border-line"
                  aria-label="Color principal"
                />
                <input
                  type="text"
                  value={form.primary_color}
                  onChange={(event) => setForm({ ...form, primary_color: event.target.value })}
                  className="input-field"
                  aria-label="Código de color principal"
                  spellCheck={false}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="tenant-secondary-color" className="text-sm font-medium text-ink">
                Color secundario
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="tenant-secondary-color"
                  type="color"
                  value={HEX_COLOR.test(form.secondary_color) ? form.secondary_color : '#0A2540'}
                  onChange={(event) => setForm({ ...form, secondary_color: event.target.value })}
                  className="h-10 w-14 cursor-pointer rounded border border-line"
                  aria-label="Color secundario"
                />
                <input
                  type="text"
                  value={form.secondary_color}
                  onChange={(event) => setForm({ ...form, secondary_color: event.target.value })}
                  className="input-field"
                  aria-label="Código de color secundario"
                  spellCheck={false}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
                className="h-4 w-4 rounded border-line text-brand-strong focus:ring-brand-strong"
              />
              Empresa activa
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={form.allow_configurator}
                onChange={(event) => setForm({ ...form, allow_configurator: event.target.checked })}
                className="h-4 w-4 rounded border-line text-brand-strong focus:ring-brand-strong"
              />
              Permitir configurador
            </label>
          </div>

          {formError && (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Guardando...' : editingClient ? 'Guardar cambios' : 'Crear empresa'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowModal(false);
                setEditingClient(null);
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
