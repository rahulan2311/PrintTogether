import { Loader2 } from 'lucide-react'

interface LoadingStateProps {
  label?: string
}

export function LoadingState({ label = 'Loading...' }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-[#68708A]">
      <Loader2 className="h-7 w-7 animate-spin text-[#6575E8]" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="glass animate-pulse space-y-3 rounded-3xl p-5">
      <div className="h-3.5 w-28 rounded-full bg-[#E2E5F2]" />
      <div className="h-7 w-20 rounded-lg bg-[#ECEEFE]" />
      <div className="h-3 w-full rounded-full bg-[#F0F2F8]" />
    </div>
  )
}
