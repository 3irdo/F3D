import React, { useState, useEffect, useRef } from 'react';
import { Camera } from 'lucide-react';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { updateProfile, uploadProfileImage } from '../../lib/api/profiles';
import { supabase } from '../../lib/supabase';

const DOCUMENT_TYPES = [
  { value: '', label: 'Sin documento' },
  { value: 'CC', label: 'Cédula de ciudadanía (CC)' },
  { value: 'CE', label: 'Cédula de extranjería (CE)' },
  { value: 'NIT', label: 'NIT' },
  { value: 'PASAPORTE', label: 'Pasaporte' },
  { value: 'OTRO', label: 'Otro' },
]

export const ProfileInfo: React.FC = () => {
  const { user, profile, isLoading, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password change state
  const [passwords, setPasswords] = useState({
    newPass: '',
    confirm: ''
  });

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    address: '',
    city: '',
    department: '',
    country: 'Colombia',
    document_type: '',
    document_number: ''
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        first_name: profile.first_name ?? '',
        last_name: profile.last_name ?? '',
        phone: profile.phone ?? '',
        address: profile.address ?? '',
        city: profile.city ?? '',
        department: profile.department ?? '',
        country: profile.country ?? 'Colombia',
        document_type: profile.document_type ?? '',
        document_number: profile.document_number ?? ''
      });
    }
  }, [profile])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    setMessage('');
    setError('');

    try {
      await updateProfile(profile.id, {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone,
        address: formData.address || undefined,
        city: formData.city || undefined,
        department: formData.department || undefined,
        country: formData.country || undefined,
        document_type: formData.document_type || undefined,
        document_number: formData.document_number || undefined
      }, profile.client_id);

      await refreshProfile();
      setMessage('Perfil actualizado correctamente');
    } catch (err: any) {
      console.error(err);
      setError(err.message ?? 'Error al actualizar perfil');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (passwords.newPass !== passwords.confirm) {
      setError('Las contraseñas no coinciden');
      return;
    }
    if (passwords.newPass.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setSaving(true);
    try {
      const { error: passError } = await supabase.auth.updateUser({
        password: passwords.newPass
      });
      if (passError) throw passError;
      setMessage('Contraseña actualizada correctamente');
      setPasswords({ newPass: '', confirm: '' });
    } catch (err: any) {
      console.error(err);
      setError(err.message ?? 'Error al cambiar contraseña');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !profile) return

    setUploadingImage(true)
    setMessage('')
    setError('')

    try {
      const imageUrl = await uploadProfileImage(file, profile.id, profile.client_id)
      await updateProfile(profile.id, { image_url: imageUrl }, profile.client_id)
      await refreshProfile()
      setMessage('Imagen de perfil actualizada correctamente')
    } catch (err: any) {
      console.error(err)
      setError(err.message ?? 'Error al subir imagen')
    } finally {
      setUploadingImage(false)
    }
  }

  if (isLoading || !profile) return <LoadingSpinner message="Cargando perfil..." />;

  const roleName = profile.roles?.name ?? 'Sin rol';
  const fullName = `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim()
  const firstNameLetter = (profile.first_name ?? '?').charAt(0).toUpperCase()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Perfil"
        description="Actualiza tus datos personales, tu imagen y tu contraseña."
      />

      {message && (
        <div className="rounded-lg border border-success/20 bg-success/10 p-3 text-sm font-medium text-success">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      <Card className="p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-6 border-b border-line pb-6">
          <div className="relative group">
            {profile.image_url ? (
              <img
                src={profile.image_url}
                alt={fullName}
                className="h-24 w-24 rounded-full object-cover ring-4 ring-line"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-strong text-3xl font-semibold text-white ring-4 ring-line">
                {firstNameLetter}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage}
              className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <Camera size={24} className="text-white" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
            {uploadingImage && (
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-xs text-white">
                Subiendo...
              </div>
            )}
          </div>
          <div>
            <h3 className="text-xl font-semibold text-ink">{fullName}</h3>
            <p className="text-sm capitalize text-ink-muted">{roleName.toLowerCase()}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Input
              label="Nombre"
              name="first_name"
              value={formData.first_name}
              onChange={handleChange}
            />
            <Input
              label="Apellido"
              name="last_name"
              value={formData.last_name}
              onChange={handleChange}
            />
            <Input
              label="Correo electrónico"
              type="email"
              name="email"
              value={user?.email ?? ''}
              disabled
            />
            <Input
              label="Teléfono"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              autoComplete="tel"
            />
            <Input
              label="Dirección"
              name="address"
              value={formData.address}
              onChange={handleChange}
              autoComplete="street-address"
              className="md:col-span-2"
            />
            <Input
              label="Ciudad"
              name="city"
              value={formData.city}
              onChange={handleChange}
              autoComplete="address-level2"
            />
            <Input
              label="Departamento"
              name="department"
              value={formData.department}
              onChange={handleChange}
              autoComplete="address-level1"
            />
            <Input
              label="País"
              name="country"
              value={formData.country}
              onChange={handleChange}
              autoComplete="country-name"
            />
            <div className="flex flex-col gap-2">
              <label htmlFor="profile-document-type" className="text-sm font-medium text-ink">
                Tipo de documento
              </label>
              <select
                id="profile-document-type"
                name="document_type"
                value={formData.document_type}
                onChange={handleChange}
                className="input-field"
              >
                {DOCUMENT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Número de documento"
              name="document_number"
              value={formData.document_number}
              onChange={handleChange}
              autoComplete="off"
            />
            <Input
              label="Rol"
              name="role"
              value={roleName}
              disabled
            />
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-ink">
              Estado:
            </span>
            <StatusBadge tone={profile.is_active !== false ? 'success' : 'neutral'}>
              {profile.is_active !== false ? 'Activo' : 'Inactivo'}
            </StatusBadge>
          </div>

          <div className="flex gap-4">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-5 sm:p-6">
        <h3 className="mb-4 text-xl font-semibold text-ink">
          Cambiar contraseña
        </h3>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <Input
            label="Nueva contraseña"
            type="password"
            value={passwords.newPass}
            onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })}
          />
          <Input
            label="Confirmar nueva contraseña"
            type="password"
            value={passwords.confirm}
            onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
          />
          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? 'Actualizando...' : 'Actualizar contraseña'}
          </Button>
        </form>
      </Card>
    </div>
  );
};
