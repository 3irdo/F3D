import React, { useState } from 'react';
import { Pencil, Users, Ban, CheckCircle, Plus } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { StatusBadge } from '../ui/StatusBadge';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { TenantSelect } from './TenantSelect';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import { getProfiles, updateProfile } from '../../lib/api/profiles';
import { createTenantUser } from '../../lib/api/users';
import { getSubscriptionByClient } from '../../lib/api/subscriptions';
import { getOrders } from '../../lib/api/orders';
import { supabase } from '../../lib/supabase';
import {
  ORDER_STATUS_LABELS,
  ROLE_LABELS,
  ROLE_TONES,
  SUBSCRIPTION_STATUS_LABELS,
  SUBSCRIPTION_STATUS_TONES,
  formatDate,
  formatMoney,
} from '../../lib/labels';

export const UserManagement: React.FC = () => {
  const { profile: authProfile, refreshProfile, role: actorRole } = useAuth();
  const scope = useTenantScope();

  const isF3D = actorRole === ROLE_NAMES.F3D;
  const isAdmin = actorRole === ROLE_NAMES.ADMIN;
  const isManager = actorRole === ROLE_NAMES.MANAGER;
  const canManage = isF3D || isAdmin;
  const canCreate = canManage || isManager;
  const createRoleNames = isF3D
    ? ['CUSTOMER', 'MANAGER', 'ADMIN']
    : isAdmin
      ? ['CUSTOMER', 'MANAGER']
      : isManager
        ? ['CUSTOMER']
        : [];
  const editRoleNames = isF3D
    ? ['CUSTOMER', 'MANAGER', 'ADMIN']
    : isAdmin
      ? ['CUSTOMER', 'MANAGER']
      : [];

  const { data: users, isLoading, error, reload } = useData<any[]>(
    async () => {
      if (!authProfile || scope.loading || !scope.clientId) return [];
      return (await getProfiles(scope.clientId)) ?? [];
    },
    [authProfile?.id, scope.clientId, scope.loading]
  );

  const { data: roles } = useData<any[]>(
    async () => {
      const { data, error: rolesError } = await supabase.from('roles').select('id_role, name');
      if (rolesError) {
        console.error(rolesError);
        throw rolesError;
      }
      return (data ?? []).filter((role: any) =>
        role.name === 'ADMIN' || role.name === 'MANAGER' || role.name === 'CUSTOMER'
      );
    },
    []
  );

  const { data: subscription } = useData<any | null>(
    async () => {
      if (!scope.clientId || isManager) return null;
      return getSubscriptionByClient(scope.clientId);
    },
    [scope.clientId, isManager]
  );

  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'CUSTOMER',
  });
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const assignableRoles = (roles ?? []).filter((role: any) =>
    editRoleNames.includes(role.name)
  );

  const { data: userOrders } = useData<any[]>(
    async () => {
      if (!editingUser || !scope.clientId) return [];
      const orders = await getOrders(scope.clientId);
      return (orders ?? []).filter((order: any) => order.customer_id === editingUser.id).slice(0, 5);
    },
    [editingUser?.id, scope.clientId]
  );

  const openEdit = (user: any) => {
    setEditingUser(user);
    setSelectedRole(user.id_role ?? '');
    setSelectedStatus(user.is_active !== false);
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormError(null);
  };

  const openCreate = () => {
    if (!scope.clientId) {
      setActionError('Selecciona una empresa antes de crear usuarios.');
      return;
    }
    setCreateForm({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      password: '',
      role: createRoleNames[0] ?? 'CUSTOMER',
    });
    setCreateError(null);
    setSuccessMessage(null);
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setCreateError(null);
  };

  const handleCreateUser = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scope.clientId) {
      setCreateError('Selecciona una empresa antes de crear usuarios.');
      return;
    }
    if (!createForm.first_name.trim()) {
      setCreateError('El nombre es obligatorio.');
      return;
    }
    if (!createForm.last_name.trim()) {
      setCreateError('El apellido es obligatorio.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email)) {
      setCreateError('El correo no es válido.');
      return;
    }
    if (createForm.password.length < 6) {
      setCreateError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (!createRoleNames.includes(createForm.role)) {
      setCreateError('No puedes asignar ese rol.');
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      await createTenantUser({
        email: createForm.email.trim(),
        password: createForm.password,
        first_name: createForm.first_name.trim(),
        last_name: createForm.last_name.trim(),
        phone: createForm.phone.trim() || undefined,
        role: createForm.role as 'CUSTOMER' | 'MANAGER' | 'ADMIN',
        client_id: scope.clientId,
      });
      closeCreateModal();
      setSuccessMessage(`Usuario ${createForm.email.trim()} creado correctamente.`);
      await reload();
    } catch (err: any) {
      console.error(err);
      setCreateError(err?.message ?? 'No se pudo crear el usuario.');
    } finally {
      setCreating(false);
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canManage) return;
    if (!scope.clientId || !editingUser) return;
    if (editingUser.id === authProfile?.id && !selectedStatus) {
      setFormError('No puedes desactivar tu propia cuenta.');
      return;
    }
    if (editingUser.is_active !== false && !selectedStatus) {
      const confirmed = window.confirm(
        'Desactivar bloquea el acceso; la cuenta de Auth se conserva.\n\n' +
        `¿Desactivar a ${editingUser.first_name} ${editingUser.last_name}?`
      );
      if (!confirmed) return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await updateProfile(
        editingUser.id,
        {
          id_role: selectedRole,
          is_active: selectedStatus,
        },
        scope.clientId
      );

      if (editingUser.id === authProfile?.id) {
        await refreshProfile();
      }

      closeModal();
      await reload();
    } catch (err: any) {
      console.error(err);
      setFormError(err?.message ?? 'No se pudo actualizar el usuario.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: any) => {
    if (!canManage) return;
    if (!scope.clientId) return;
    if (user.id === authProfile?.id) return;

    const isActive = user.is_active !== false;
    const message = isActive
      ? 'Desactivar bloquea el acceso; la cuenta de Auth se conserva.\n\n' +
        `¿Desactivar a ${user.first_name} ${user.last_name}?`
      : `¿Reactivar a ${user.first_name} ${user.last_name}?`;
    if (!window.confirm(message)) return;

    setActionError(null);
    setToggling(user.id);
    try {
      await updateProfile(user.id, { is_active: !isActive }, scope.clientId);
      await reload();
    } catch (err: any) {
      console.error(err);
      setActionError(
        err?.message ??
        (isActive ? 'No se pudo desactivar el usuario.' : 'No se pudo activar el usuario.')
      );
    } finally {
      setToggling(null);
    }
  };

  if (!authProfile) return <LoadingSpinner message="Cargando perfil..." />;
  if (scope.error) return <ErrorMessage message={scope.error} />;
  if (scope.loading || isLoading) return <LoadingSpinner message="Cargando usuarios..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink">Usuarios</h2>
          <p className="mt-1 text-sm text-ink-muted">Miembros y roles de la empresa.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <TenantSelect
            isF3D={scope.isF3D}
            clients={scope.clients}
            value={scope.clientId}
            onChange={scope.setClientId}
          />
          {canCreate && (
            <Button
              variant="primary"
              onClick={openCreate}
              disabled={!scope.clientId}
              className="w-full sm:w-auto"
            >
              <span className="inline-flex items-center gap-2">
                <Plus size={18} aria-hidden="true" />
                Nuevo usuario
              </span>
            </Button>
          )}
        </div>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Users size={18} className="text-brand-strong" aria-hidden="true" />
            <span className="text-ink-muted">Suscripción:</span>
            {isManager ? (
              <span className="text-ink-muted">No disponible para gestores</span>
            ) : subscription ? (
              <>
                <span className="font-semibold text-ink">
                  {subscription.plans?.name ?? 'Plan'}
                </span>
                <StatusBadge tone={SUBSCRIPTION_STATUS_TONES[subscription.status] ?? 'neutral'}>
                  {SUBSCRIPTION_STATUS_LABELS[subscription.status] ?? subscription.status}
                </StatusBadge>
                {subscription.current_period_end && (
                  <span className="text-ink-muted">
                    · renueva {formatDate(subscription.current_period_end)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-ink-muted">Sin suscripción registrada</span>
            )}
          </div>
        </div>
      </Card>

      {actionError && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 p-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      {successMessage && (
        <div role="status" className="rounded-lg border border-success/25 bg-success/10 p-3 text-sm text-success">
          {successMessage}
        </div>
      )}

      {!scope.clientId ? (
        <Card className="p-5 sm:p-6">
          <p className="text-sm text-ink-muted">
            {scope.isF3D
              ? 'Elige una empresa para ver sus usuarios.'
              : 'Tu perfil no tiene una empresa asignada.'}
          </p>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[760px]">
              <caption className="sr-only">Usuarios de la empresa</caption>
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Teléfono</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {(users ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-ink-muted">
                      No hay usuarios registrados.
                    </td>
                  </tr>
                ) : (
                  (users ?? []).map((user: any) => {
                    const roleName = user.roles?.name ?? 'Sin rol';
                    const isSelf = user.id === authProfile.id;
                    const isActive = user.is_active !== false;
                    return (
                      <tr key={user.id}>
                        <td className="font-medium text-ink">
                          {user.first_name} {user.last_name}
                          {isSelf && (
                            <span className="ml-2 text-xs text-ink-muted">(tú)</span>
                          )}
                        </td>
                        <td className="text-sm text-ink-muted">{user.email ?? '—'}</td>
                        <td className="text-sm text-ink-muted">{user.phone ?? '—'}</td>
                        <td>
                          <StatusBadge tone={ROLE_TONES[roleName] ?? 'neutral'}>
                            {ROLE_LABELS[roleName] ?? roleName}
                          </StatusBadge>
                        </td>
                        <td>
                          <StatusBadge tone={user.is_active !== false ? 'success' : 'neutral'}>
                            {user.is_active !== false ? 'Activo' : 'Inactivo'}
                          </StatusBadge>
                        </td>
                        <td>
                          {canManage ? (
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEdit(user)}
                                aria-label={`Editar a ${user.first_name} ${user.last_name}`}
                                className="rounded-lg p-2 text-brand-strong transition-colors hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                              >
                                <Pencil size={18} />
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleActive(user)}
                                  disabled={toggling === user.id}
                                  aria-label={`${isActive ? 'Desactivar' : 'Activar'} a ${user.first_name} ${user.last_name}`}
                                  title={isActive ? 'Desactivar usuario' : 'Activar usuario'}
                                  className={`rounded-lg p-2 transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 ${
                                    isActive
                                      ? 'text-warning hover:bg-warning/10 focus-visible:ring-warning'
                                      : 'text-success hover:bg-success/10 focus-visible:ring-success'
                                  }`}
                                >
                                  {isActive ? <Ban size={18} /> : <CheckCircle size={18} />}
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="block text-right text-xs text-ink-muted">Solo lectura</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        isOpen={showModal}
        onClose={closeModal}
        title={editingUser ? `${editingUser.first_name} ${editingUser.last_name}` : ''}
        size="lg"
      >
        {editingUser && (
          <div className="space-y-6">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label htmlFor="user-role" className="text-sm font-medium text-ink">
                    Rol
                  </label>
                  <select
                    id="user-role"
                    value={selectedRole}
                    onChange={(event) => setSelectedRole(event.target.value)}
                    className="input-field"
                    required
                  >
                    <option value="">Seleccionar rol</option>
                    {assignableRoles.map((role: any) => (
                      <option key={role.id_role} value={role.id_role}>
                        {ROLE_LABELS[role.name] ?? role.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="user-status" className="text-sm font-medium text-ink">
                    Estado
                  </label>
                  <select
                    id="user-status"
                    value={selectedStatus ? 'active' : 'inactive'}
                    onChange={(event) => setSelectedStatus(event.target.value === 'active')}
                    className="input-field"
                    disabled={editingUser.id === authProfile?.id}
                  >
                    <option value="active">Activo</option>
                    <option value="inactive">Inactivo</option>
                  </select>
                  {editingUser.id === authProfile?.id && (
                    <p className="text-xs text-ink-muted">
                      No puedes desactivar tu propia cuenta.
                    </p>
                  )}
                </div>
              </div>
              {formError && (
                <p role="alert" className="text-sm text-danger">
                  {formError}
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-2">
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? 'Guardando...' : 'Guardar cambios'}
                </Button>
                <Button type="button" variant="outline" onClick={closeModal}>
                  Cancelar
                </Button>
              </div>
            </form>

            <hr className="border-line" />

            <div>
              <h3 className="mb-3 text-lg font-semibold text-ink">Últimos pedidos</h3>
              {(userOrders ?? []).length === 0 ? (
                <p className="text-sm text-ink-muted">Este usuario no tiene pedidos registrados.</p>
              ) : (
                <ul className="space-y-2">
                  {(userOrders ?? []).map((order: any) => (
                    <li
                      key={order.id_order}
                      className="flex flex-wrap justify-between items-center gap-2 rounded-lg bg-muted p-3 text-sm"
                    >
                      <span className="font-medium text-ink">{order.order_number}</span>
                      <span className="text-ink-muted">
                        {ORDER_STATUS_LABELS[order.status] ?? order.status}
                      </span>
                      <span className="font-semibold text-ink">{formatMoney(order.total)}</span>
                      <span className="text-xs text-ink-muted">{formatDate(order.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showCreateModal}
        onClose={closeCreateModal}
        title="Nuevo usuario"
        size="lg"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nombre"
              name="new-user-first-name"
              value={createForm.first_name}
              onChange={(event) => setCreateForm({ ...createForm, first_name: event.target.value })}
              required
              autoComplete="given-name"
            />
            <Input
              label="Apellido"
              name="new-user-last-name"
              value={createForm.last_name}
              onChange={(event) => setCreateForm({ ...createForm, last_name: event.target.value })}
              required
              autoComplete="family-name"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Correo"
              name="new-user-email"
              type="email"
              value={createForm.email}
              onChange={(event) => setCreateForm({ ...createForm, email: event.target.value })}
              required
              autoComplete="email"
              spellCheck={false}
            />
            <Input
              label="Teléfono"
              name="new-user-phone"
              type="tel"
              value={createForm.phone}
              onChange={(event) => setCreateForm({ ...createForm, phone: event.target.value })}
              autoComplete="tel"
            />
          </div>

          <Input
            label="Contraseña"
            name="new-user-password"
            type="password"
            value={createForm.password}
            onChange={(event) => setCreateForm({ ...createForm, password: event.target.value })}
            required
            autoComplete="new-password"
            min={6}
          />

          <div className="flex flex-col gap-2">
            <label htmlFor="new-user-role" className="text-sm font-medium text-ink">
              Rol <span className="text-danger">*</span>
            </label>
            <select
              id="new-user-role"
              value={createForm.role}
              onChange={(event) => setCreateForm({ ...createForm, role: event.target.value })}
              className="input-field"
              required
            >
              {createRoleNames.map((roleName) => (
                <option key={roleName} value={roleName}>
                  {ROLE_LABELS[roleName] ?? roleName}
                </option>
              ))}
            </select>
            <p className="text-xs text-ink-muted">
              La cuenta se crea con acceso inmediato y la contraseña definida.
            </p>
          </div>

          {createError && (
            <p role="alert" className="text-sm text-danger">
              {createError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Creando...' : 'Crear usuario'}
            </Button>
            <Button type="button" variant="outline" onClick={closeCreateModal}>
              Cancelar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
