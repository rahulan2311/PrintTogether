import type { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg'
  interactive?: boolean
  solid?: boolean
  children: ReactNode
}

const paddingMap = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

export function Card({
  padding = 'md',
  interactive = false,
  solid = false,
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-3xl ${
        solid
          ? 'border border-[#E6E9F4] bg-white shadow-[0_6px_24px_-12px_rgba(32,36,58,0.10)]'
          : 'glass'
      } ${interactive ? 'glass-hover' : ''} ${paddingMap[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
