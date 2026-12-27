import { Printer } from 'lucide-react'

interface LogoProps {
  compact?: boolean
  inverted?: boolean
}

export function Logo({ compact = false, inverted = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-[0_6px_18px_-6px_rgba(101,117,232,0.55)] ${
          inverted
            ? 'bg-white text-[#6575E8]'
            : 'bg-gradient-to-br from-[#6575E8] to-[#A9A0F5] text-white'
        }`}
      >
        <Printer className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
      </span>
      {!compact && (
        <span className="font-display text-xl font-bold tracking-tight leading-none">
          <span className={inverted ? 'text-white' : 'text-[#20243A]'}>Print</span>
          <span className={inverted ? 'text-[#DCE0FF]' : 'text-[#6575E8]'}>Together</span>
        </span>
      )}
    </span>
  )
}
