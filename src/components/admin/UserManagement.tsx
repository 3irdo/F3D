import React, { useState } from 'react';
import { CreditCard as Edit, Users, Ban, CheckCircle } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { TenantSelect } from './TenantSelect';
import { useAuth } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import { getProfiles, updateProfile } from '../../lib/api/profiles';
import { getSubscriptionByClient } from '../../lib/api/subscriptions';
import { getOrders } from '../../lib/api/orders';
import { supabase } from '../../lib/supabase';
import {
  ORDER_STATUS_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
  SUBSCRIPTION_STATUS_STYLES,
  formatDate,
  formatMoney,
} from '../../lib/labels';

export const UserManagement: React.FC = () => {
  const { profile: authProfile, refreshProfile } = useAuth();
  const scope = useTenantScope();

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
      return (data ?? []).filter((role: any) => role.name === 'ADMIN' || role.name === 'CUSTOMER');
    },
    []
  );

  const { data: subscription } = useData<any | null>(
    async () => {
      if (!scope.clientId) return null;
      return getSubscriptionByClient(scope.clientId);
    },
    [scope.clientId]
  );

  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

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

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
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
          <h2 className="text-2xl font-bold text-primary-dark">Usuarios</h2>
          <p className="text-sm text-text-secondary mt-1">Miembros y roles de la empresa.</p>
        </div>
        <TenantSelect
          isF3D={scope.isF3D}
          clients={scope.clients}
          value={scope.clientId}
          onChange={scope.setClientId}
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Users size={18} className="text-primary" aria-hidden="true" />
            <span className="text-text-secondary">Suscripción:</span>
            {subscription ? (
              <>
                <span className="font-semibold text-primary-dark">
                  {subscription.plans?.name ?? 'Plan'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    SUBSCRIPTION_STATUS_STYLES[subscription.status] ?? 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {SUBSCRIPTION_STATUS_LABELS[subscription.status] ?? subscription.status}
                </span>
                {subscription.current_period_end && (
                  <span className="text-text-secondary">
                    · renueva {formatDate(subscription.current_period_end)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-text-secondary">Sin suscripción registrada</span>
            )}
          </div>
        </div>
      </Card>

      {actionError && (
        <div role="alert" className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
          {actionError}
        </div>
      )}

      {!scope.clientId ? (
        <Card>
          <p className="text-text-secondary text-sm">
            {scope.isF3D
              ? 'Elige una empresa para ver sus usuarios.'
              : 'Tu perfil no tiene una empresa asignada.'}
          </p>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <caption className="sr-only">Usuarios de la empresa</caption>
              <thead>
                <tr className="border-b border-gray-200">
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Nombre</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Correo</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Teléfono</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Rol</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Estado</th>
                  <th scope="col" className="text-right py-4 px-4 font-semibold text-text-primary">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {(users ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-text-secondary">
                      No hay usuarios registrados.
                    </td>
                  </tr>
                ) : (
                  (users ?? []).map((user: any) => {
                    const roleName = user.roles?.name ?? 'Sin rol';
                    const isSelf = user.id === authProfile.id;
                    const isActive = user.is_active !== false;
                    return (
                      <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4 font-medium">
                          {user.first_name} {user.last_name}
                          {isSelf && (
                            <span className="ml-2 text-xs text-text-secondary">(tú)</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-sm text-text-secondary">{user.email ?? '—'}</td>
                        <td className="py-4 px-4 text-sm text-text-secondary">{user.phone ?? '—'}</td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              roleName === 'ADMIN'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {roleName}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              user.is_active !== false
                                ? 'bg-accent-yellow text-primary-dark'
                                : 'bg-gray-200 text-text-secondary'
                            }`}
                          >
                            {user.is_active !== false ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(user)}
                              aria-label={`Editar a ${user.first_name} ${user.last_name}`}
                              className="p-2 rounded-lg text-primary hover:bg-blue-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              <Edit size={18} />
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleToggleActive(user)}
                                disabled={toggling === user.id}
                                aria-label={`${isActive ? 'Desactivar' : 'Activar'} a ${user.first_name} ${user.last_name}`}
                                title={isActive ? 'Desactivar usuario' : 'Activar usuario'}
                                className={`p-2 rounded-lg transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 ${
                                  isActive
                                    ? 'text-amber-600 hover:bg-amber-50 focus-visible:ring-amber-400'
                                    : 'text-green-700 hover:bg-green-50 focus-visible:ring-green-400'
                                }`}
                              >
                                {isActive ? <Ban size={18} /> : <CheckCircle size={18} />}
                              </button>
                            )}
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
                  <label htmlFor="user-role" className="text-sm font-medium text-text-primary">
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
                    {(roles ?? []).map((role: any) => (
                      <option key={role.id_role} value={role.id_role}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="user-status" className="text-sm font-medium text-text-primary">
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
                    <p className="text-xs text-text-secondary">
                      No puedes desactivar tu propia cuenta.
                    </p>
                  )}
                </div>
              </div>
              {formError && (
                <p role="alert" className="text-sm text-red-600">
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

            <hr className="border-gray-200" />

            <div>
              <h3 className="text-lg font-bold text-primary-dark mb-3">Últimos pedidos</h3>
              {(userOrders ?? []).length === 0 ? (
                <p className="text-sm text-text-secondary">Este usuario no tiene pedidos registrados.</p>
              ) : (
                <ul className="space-y-2">
                  {(userOrders ?? []).map((order: any) => (
                    <li
                      key={order.id_order}
                      className="flex flex-wrap justify-between items-center gap-2 bg-gray-50 p-3 rounded-lg text-sm"
                    >
                      <span className="font-medium text-primary-dark">{order.order_number}</span>
                      <span className="text-text-secondary">
                        {ORDER_STATUS_LABELS[order.status] ?? order.status}
                      </span>
                      <span className="font-semibold text-primary">{formatMoney(order.total)}</span>
                      <span className="text-text-secondary text-xs">{formatDate(order.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
