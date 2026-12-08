import React, { useState } from 'react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { withBase } from '../../lib/withBase'
import { register } from '../../lib/auth'
import { BrandLogo } from '../ui/BrandLogo'

const DOCUMENT_TYPES = [
  { value: '', label: 'Sin documento (opcional)' },
  { value: 'CC', label: 'Cédula de ciudadanía (CC)' },
  { value: 'CE', label: 'Cédula de extranjería (CE)' },
  { value: 'NIT', label: 'NIT' },
  { value: 'PASAPORTE', label: 'Pasaporte' },
  { value: 'OTRO', label: 'Otro' },
]

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  department: '',
  country: 'Colombia',
  documentType: '',
  documentNumber: '',
  password: '',
  confirmPassword: '',
}

export const RegisterForm: React.FC = () => {
  const [formData, setFormData] = useState(initialForm)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (formData.password !== formData.confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden')
      return
    }

    setIsLoading(true)

    try {
      const result = await register({
        email: formData.email,
        password: formData.password,
        fullName: formData.fullName,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        department: formData.department,
        country: formData.country,
        documentType: formData.documentType || undefined,
        documentNumber: formData.documentNumber || undefined,
      })

      if (result.session) {
        window.location.href = withBase('dashboard')
        return
      }

      // Supabase tiene la confirmación de email activada: aún no hay sesión.
      setSuccessMsg(
        'Cuenta creada. Revisa tu correo y confirma el enlace antes de iniciar sesión.'
      )
      setFormData(initialForm)
    } catch (err: any) {
      const message = err?.message ?? ''
      if (message.toLowerCase().includes('already registered')) {
        setErrorMsg('Ese correo ya tiene una cuenta. Inicia sesión o usa otro correo.')
      } else {
        setErrorMsg(message || 'Error al registrarse')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="bg-surface border border-line rounded-xl p-8 md:p-10 w-full max-w-2xl">
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <BrandLogo size="lg" />
        </div>
        <h1 className="text-2xl font-semibold text-ink mb-1 tracking-tight">Crea tu cuenta</h1>
        <h2 className="text-sm text-ink-muted">Compra en cualquier empresa de Fraktal 3D</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            type="text"
            name="fullName"
            label="Nombre completo"
            placeholder="Juan Pérez"
            value={formData.fullName}
            onChange={handleChange}
            autoComplete="name"
            required
          />

          <Input
            type="email"
            name="email"
            label="Correo"
            placeholder="tucorreo@gmail.com"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            spellCheck={false}
            required
          />

          <Input
            type="tel"
            name="phone"
            label="Teléfono"
            placeholder="+57 300 123 4567"
            value={formData.phone}
            onChange={handleChange}
            autoComplete="tel"
            required
          />

          <div className="flex flex-col gap-2">
            <label htmlFor="register-document-type" className="text-sm font-medium text-ink">
              Tipo de documento
            </label>
            <select
              id="register-document-type"
              name="documentType"
              value={formData.documentType}
              onChange={handleChange}
              className="input-field"
              autoComplete="off"
            >
              {DOCUMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <Input
            type="text"
            name="documentNumber"
            label="Número de documento (opcional)"
            value={formData.documentNumber}
            onChange={handleChange}
            autoComplete="off"
          />

          <Input
            type="text"
            name="country"
            label="País"
            value={formData.country}
            onChange={handleChange}
            autoComplete="country-name"
            required
          />

          <Input
            type="text"
            name="address"
            label="Dirección"
            placeholder="Calle 123 #45-67"
            value={formData.address}
            onChange={handleChange}
            autoComplete="street-address"
            className="sm:col-span-2"
            required
          />

          <Input
            type="text"
            name="city"
            label="Ciudad"
            placeholder="Medellín"
            value={formData.city}
            onChange={handleChange}
            autoComplete="address-level2"
            required
          />

          <Input
            type="text"
            name="department"
            label="Departamento"
            placeholder="Antioquia"
            value={formData.department}
            onChange={handleChange}
            autoComplete="address-level1"
            required
          />

          <Input
            type="password"
            name="password"
            label="Contraseña"
            value={formData.password}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />

          <Input
            type="password"
            name="confirmPassword"
            label="Confirmar contraseña"
            value={formData.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
        </div>

        {successMsg && (
          <p role="status" className="border border-success/20 bg-success/10 text-success p-3 rounded-lg text-sm font-medium text-center">
            {successMsg}
          </p>
        )}

        {errorMsg && (
          <p role="alert" className="text-danger text-sm text-center">{errorMsg}</p>
        )}

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={isLoading}
        >
          {isLoading ? 'Registrando...' : 'Registrarse'}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-ink-muted">
          ¿Ya tienes una cuenta?{' '}
          <a href={withBase('login')} className="text-brand-strong font-medium hover:underline">
            Iniciar sesión
          </a>
        </p>
      </div>
    </div>
  )
}
