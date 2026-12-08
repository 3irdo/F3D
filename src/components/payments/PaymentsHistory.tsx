import React, { useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { TenantSelect } from '../admin/TenantSelect';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import { getPayments, getPaymentsByUserId, createPayment, deletePayment } from '../../lib/api/payments';
import { getProfiles } from '../../lib/api/profiles';
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_STYLES,
  PAYMENT_TYPE_LABELS,
  formatDate,
  formatMoney,
} from '../../lib/labels';

const emptyForm = { user_id: '', amount: '', concept: '', payment_method: 'CASH' };

export const PaymentHistory: React.FC = () => {
  const { profile, hasRole } = useAuth();
  const isF3D = hasRole(ROLE_NAMES.F3D);
  const isAdmin = hasRole(ROLE_NAMES.ADMIN);
  const canManage = isF3D || isAdmin;
  const scope = useTenantScope();

  const { data: payments, isLoading, error, reload } = useData<any[]>(
    async () => {
      if (!profile || scope.loading) return [];
      if (canManage) {
        if (!scope.clientId) return [];
        return (await getPayments(scope.clientId)) ?? [];
      }
      return (await getPaymentsByUserId(profile.id, scope.clientId)) ?? [];
    },
    [profile?.id, scope.clientId, scope.loading, canManage]
  );

  const { data: profiles } = useData<any[]>(
    async () => {
      if (!canManage || !scope.clientId) return [];
      return (await getProfiles(scope.clientId)) ?? [];
    },
    [scope.clientId, canManage]
  );

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const profileMap = new Map((profiles ?? []).map((p: any) => [p.id, p]));
  const selectableProfiles = (profiles ?? []).filter((p: any) => p.is_active !== false);

  const openCreate = () => {
    setForm(emptyForm);
    setFormError(null);
    setActionError(null);
    setShowModal(true);
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scope.clientId) {
      setFormError('Selecciona una empresa antes de registrar un pago.');
      return;
    }
    const amount = Number(form.amount);
    if (!form.user_id) {
      setFormError('Selecciona el usuario del pago.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError('El monto debe ser mayor a cero.');
      return;
    }

    setSaving(true);
    setFormError(null);
    setActionError(null);
    try {
      await createPayment(
        {
          user_id: form.user_id,
          amount,
          concept: form.concept || undefined,
          payment_method: form.payment_method as any,
          status: 'PAID',
          payment_type: 'ORDER',
        },
        scope.clientId
      );

      setForm(emptyForm);
      setShowModal(false);
      await reload();
    } catch (err: any) {
      console.error(err);
      setFormError(err?.message ?? 'No se pudo registrar el pago.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (payment: any) => {
    if (!canManage || !scope.clientId) return;
    if (!window.confirm('¿Eliminar este pago?')) return;
    setActionError(null);
    setDeleting(payment.id_payment);
    try {
      await deletePayment(payment.id_payment, scope.clientId);
      await reload();
    } catch (err: any) {
      console.error(err);
      setActionError(err?.message ?? 'No se pudo eliminar el pago.');
    } finally {
      setDeleting(null);
    }
  };

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />;
  if (scope.error) return <ErrorMessage message={scope.error} />;
  if (scope.loading || isLoading) return <LoadingSpinner message="Cargando pagos..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-dark">Pagos</h1>
          <p className="text-sm text-text-secondary mt-1">
            {canManage ? 'Pagos registrados en la empresa.' : 'Tus pagos registrados.'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <TenantSelect
            isF3D={scope.isF3D}
            clients={scope.clients}
            value={scope.clientId}
            onChange={scope.setClientId}
          />
          {canManage && scope.clientId && (
            <Button variant="accent" onClick={openCreate} className="w-full sm:w-auto">
              <span className="inline-flex items-center gap-2">
                <Plus size={18} aria-hidden="true" />
                Registrar pago
              </span>
            </Button>
          )}
        </div>
      </div>

      {actionError && (
        <div role="alert" className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
          {actionError}
        </div>
      )}

      {!scope.clientId && !isF3D ? (
        <Card>
          <p className="text-text-secondary text-sm">Tu perfil no tiene una empresa asignada.</p>
        </Card>
      ) : !scope.clientId ? (
        <Card>
          <p className="text-text-secondary text-sm">Elige una empresa para ver sus pagos.</p>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px]">
              <caption className="sr-only">Historial de pagos</caption>
              <thead>
                <tr className="border-b border-gray-200">
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Usuario</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Concepto</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Tipo</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Estado</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Método</th>
                  <th scope="col" className="text-right py-4 px-4 font-semibold text-text-primary">Monto</th>
                  <th scope="col" className="text-left py-4 px-4 font-semibold text-text-primary">Fecha</th>
                  {canManage && <th scope="col" className="text-right py-4 px-4 font-semibold text-text-primary">Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {(payments ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 8 : 7} className="py-8 text-center text-text-secondary">
                      No hay pagos registrados.
                    </td>
                  </tr>
                ) : (
                  (payments ?? []).map((payment: any) => {
                    const embedded = payment.profiles;
                    const fallback = profileMap.get(payment.user_id);
                    const person = embedded ?? fallback;
                    const personName = person
                      ? `${person.first_name ?? ''} ${person.last_name ?? ''}`.trim() || person.email
                      : '—';

                    return (
                      <tr key={payment.id_payment} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4 text-sm font-medium">{personName}</td>
                        <td className="py-4 px-4">{payment.concept || 'Pago'}</td>
                        <td className="py-4 px-4 text-sm text-text-secondary">
                          {PAYMENT_TYPE_LABELS[payment.payment_type] ?? payment.payment_type}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              PAYMENT_STATUS_STYLES[payment.status] ?? 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-sm text-text-secondary">
                          {PAYMENT_METHOD_LABELS[payment.payment_method] ?? payment.payment_method}
                        </td>
                        <td className="py-4 px-4 text-right font-semibold text-primary">
                          {formatMoney(payment.amount)}
                        </td>
                        <td className="py-4 px-4 text-sm text-text-secondary">
                          {formatDate(payment.created_at)}
                        </td>
                        {canManage && (
                          <td className="py-4 px-4">
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleDelete(payment)}
                                disabled={deleting === payment.id_payment}
                                aria-label={`Eliminar pago ${payment.concept ?? payment.id_payment}`}
                                className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Registrar pago">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="payment-user" className="text-sm font-medium text-text-primary">
              Usuario <span className="text-red-500">*</span>
            </label>
            <select
              id="payment-user"
              value={form.user_id}
              onChange={(event) => setForm({ ...form, user_id: event.target.value })}
              className="input-field"
              required
            >
              <option value="">Seleccionar usuario</option>
              {selectableProfiles.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {`${p.first_name ?? ''} ${p.last_name ?? ''}`.trim() || p.email}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Monto (COP)"
            type="number"
            inputMode="decimal"
            min={0}
            step={1}
            placeholder="0"
            value={form.amount}
            onChange={(event) => setForm({ ...form, amount: event.target.value })}
            required
          />

          <Input
            label="Concepto"
            value={form.concept}
            onChange={(event) => setForm({ ...form, concept: event.target.value })}
            placeholder="Ej: Pedido F3D-2026…"
          />

          <div className="flex flex-col gap-2">
            <label htmlFor="payment-method" className="text-sm font-medium text-text-primary">
              Método de pago <span className="text-red-500">*</span>
            </label>
            <select
              id="payment-method"
              value={form.payment_method}
              onChange={(event) => setForm({ ...form, payment_method: event.target.value })}
              className="input-field"
              required
            >
              {PAYMENT_METHOD_OPTIONS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>

          {formError && (
            <p role="alert" className="text-sm text-red-600">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Guardando...' : 'Registrar pago'}
            </Button>
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
