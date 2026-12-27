import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="glass flex flex-col items-center justify-center rounded-3xl border-dashed border-[#D2D8FA] px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECEEFE] text-[#6575E8]">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-[#20243A]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#68708A]">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
