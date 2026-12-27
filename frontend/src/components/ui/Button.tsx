import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

type ButtonVariant = 'primary' | 'secondary' | 'sage' | 'outline' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  fullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#6575E8] text-white hover:bg-[#5060D6] focus-visible:ring-[#6575E8] shadow-[0_6px_20px_-6px_rgba(101,117,232,0.55)] disabled:bg-[#B8C0F5] disabled:shadow-none',
  secondary:
    'bg-[#20243A] text-white hover:bg-[#2F3554] focus-visible:ring-[#20243A] shadow-sm disabled:bg-[#858BA0]',
  sage:
    'bg-[#ECEEFE] text-[#4452C9] hover:bg-[#E0E4FC] focus-visible:ring-[#6575E8] border border-white/80',
  outline:
    'border border-[#DDE1F0] bg-white/85 text-[#20243A] hover:bg-white hover:border-[#A9A0F5] focus-visible:ring-[#6575E8] disabled:text-[#A2A8BC]',
  ghost:
    'bg-transparent text-[#4F5670] hover:bg-white/75 hover:text-[#20243A] focus-visible:ring-[#6575E8]',
  danger:
    'bg-[#D64550] text-white hover:bg-[#BC333E] focus-visible:ring-[#D64550] shadow-sm disabled:bg-red-300',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-10 px-4 text-sm rounded-xl gap-1.5',
  md: 'h-11 px-5 text-[15px] rounded-xl gap-2',
  lg: 'h-13 px-7 text-base rounded-2xl gap-2.5',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.985] cursor-pointer disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F5FA] ${variantClasses[variant]} ${sizeClasses[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  )
}
