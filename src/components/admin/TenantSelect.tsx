import React, { useId } from 'react'
import { Building2 } from 'lucide-react'
import type { TenantOption } from '../../hooks/useTenantScope'

interface TenantSelectProps {
  isF3D: boolean
  clients: TenantOption[]
  value: string | null
  onChange: (id: string) => void
  className?: string
  label?: string
  id?: string
}

/**
 * Selector de empresa (tenant). Solo se muestra al rol F3D.
 */
export const TenantSelect: React.FC<TenantSelectProps> = ({
  isF3D,
  clients,
  value,
  onChange,
  className = '',
  label = 'Empresa',
  id,
}) => {
  const generatedId = useId()
  const selectId = id ?? `tenant-select-${generatedId}`

  if (!isF3D) return null

  return (
    <div className={`flex w-full flex-col gap-1.5 sm:w-auto ${className}`}>
      <label
        htmlFor={selectId}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink"
      >
        <Building2 size={15} className="text-ink-muted" aria-hidden="true" />
        {label}
      </label>
      <select
        id={selectId}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        className="input-field text-sm py-1.5 pr-8 w-full sm:min-w-[200px]"
        disabled={clients.length === 0}
      >
        {clients.length === 0 ? (
          <option value="">Sin empresas disponibles</option>
        ) : (
          clients.map((client) => (
            <option key={client.id_client} value={client.id_client}>
              {client.name}
            </option>
          ))
        )}
      </select>
    </div>
  )
}
