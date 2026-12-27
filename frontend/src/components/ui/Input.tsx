import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?: string
  hint?: string
  error?: string
  prefix?: ReactNode
  suffix?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, prefix, suffix, id, className = '', ...props },
  ref
) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-[#20243A]">
          {label}
        </label>
      )}
      <div
        className={`flex items-center rounded-xl border bg-white transition-all focus-within:ring-3 ${
          error
            ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-100'
            : 'border-[#DCE0EE] hover:border-[#A9A0F5] focus-within:border-[#6575E8] focus-within:ring-[#6575E8]/15'
        }`}
      >
        {prefix && (
          <div className="flex items-center rounded-l-xl border-r border-[#E6E9F4] bg-[#F4F5FA] px-4 py-3 text-sm font-semibold text-[#20243A]">
            {prefix}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full rounded-xl bg-transparent px-4 py-3 text-[15px] text-[#20243A] placeholder:text-[#989FB4] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F4F5FA] disabled:text-[#68708A] ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {suffix && <div className="pr-3.5 text-[#858BA0]">{suffix}</div>}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-semibold text-[#C63641]" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-[#68708A]">{hint}</p>
      )}
    </div>
  )
})
