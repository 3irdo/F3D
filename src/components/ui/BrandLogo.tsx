import React from 'react'
import { withBase } from '../../lib/withBase'

interface BrandLogoProps {
  variant?: 'light' | 'dark'
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
}

const iconSizes = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14'
}

const textSizes = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-3xl'
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
  showText = true,
  className = ''
}) => {
  const wordColor = variant === 'dark' ? 'text-white' : 'text-primary-dark'

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src={withBase('/brand/fraktal-icon.png')}
        alt={showText ? '' : 'Fraktal 3D'}
        className={`${iconSizes[size]} object-contain shrink-0`}
        width={512}
        height={512}
      />
      {showText && (
        <span className={`${textSizes[size]} font-semibold tracking-tight leading-none ${wordColor}`}>
          Fraktal <span className="text-brand-yellow">3D</span>
        </span>
      )}
    </span>
  )
}
