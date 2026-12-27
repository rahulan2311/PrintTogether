import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'
import type { ToastMessage } from '../../types'

const toastMeta: Record<ToastMessage['variant'], { icon: typeof Info; classes: string }> = {
  success: {
    icon: CheckCircle2,
    classes: 'border-[#C2E2E8] text-[#20243A] [&_.toast-icon]:text-[#2890A2]',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-[#F5C6CE] text-[#20243A] [&_.toast-icon]:text-[#D64550]',
  },
  warning: {
    icon: TriangleAlert,
    classes: 'border-[#F2DCB0] text-[#20243A] [&_.toast-icon]:text-[#D6921F]',
  },
  info: {
    icon: Info,
    classes: 'border-[#D2D8FA] text-[#20243A] [&_.toast-icon]:text-[#6575E8]',
  },
}

export function ToastContainer() {
  const { toasts, dismissToast } = useAppState()
  if (toasts.length === 0) return null

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const meta = toastMeta[toast.variant]
        const Icon = meta.icon
        return (
          <div
            key={toast.id}
            className={`glass-strong flex items-start gap-3 rounded-2xl border p-4 ${meta.classes}`}
          >
            <Icon className="toast-icon mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#68708A]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-1 text-[#858BA0] hover:bg-[#F4F5FA] hover:text-[#20243A] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
