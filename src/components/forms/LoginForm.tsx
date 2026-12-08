import React, { useEffect, useState } from 'react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { withBase } from '../../lib/withBase'
import { useAuth } from '../../context/AuthContext'
import { BrandLogo } from '../ui/BrandLogo'

export const LoginForm: React.FC = () => {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    if (params.get('inactive') === '1') {
      setErrorMsg('Tu cuenta está desactivada. Contacta al administrador.')
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMsg('')

    try {
      await login(email, password)
      window.location.href = withBase('dashboard')
    } catch (err: any) {
      const message = String(err?.message ?? '')
      if (message.toLowerCase().includes('invalid login credentials')) {
        setErrorMsg('Correo o contraseña incorrectos.')
      } else if (message.toLowerCase().includes('email not confirmed')) {
        setErrorMsg('Debes confirmar tu correo antes de iniciar sesión.')
      } else {
        setErrorMsg(message || 'No se pudo iniciar sesión. Inténtalo de nuevo.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="bg-surface border border-line rounded-xl p-8 md:p-10 w-full max-w-md">
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <BrandLogo size="lg" />
        </div>
        <h1 className="text-2xl font-semibold text-ink mb-1 tracking-tight">Bienvenido de nuevo</h1>
        <h2 className="text-sm text-ink-muted">Inicia sesión en tu cuenta</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          type="email"
          label="Correo"
          name="email"
          placeholder="tucorreo@gmail.com"
          autoComplete="email"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          type="password"
          label="Contraseña"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {errorMsg && (
          <p role="alert" aria-live="polite" className="text-danger text-sm text-center">{errorMsg}</p>
        )}

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={isLoading}
        >
          {isLoading ? 'Iniciando…' : 'Iniciar sesión'}
        </Button>
      </form>

      <div className="mt-6 text-center space-y-2">
        <p className="text-sm text-ink-muted">
          ¿No tienes una cuenta?{' '}
          <a href={withBase('register')} className="text-brand-strong font-medium hover:underline">
            Registrarse
          </a>
        </p>
      </div>
    </div>
  )
}
