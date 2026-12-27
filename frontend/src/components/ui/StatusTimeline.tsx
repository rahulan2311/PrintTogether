import { AlertTriangle, Check, Clock, PackageCheck, Printer, RotateCcw, Wallet } from 'lucide-react'
import type { OrderStatus } from '../../types'

const MAIN_STEPS: { key: OrderStatus; label: string; description: string; icon: typeof Clock }[] = [
  { key: 'awaiting_payment', label: 'Awaiting Payment', description: 'Order created, waiting for payment.', icon: Clock },
  { key: 'paid', label: 'Paid', description: 'Payment verified and queued for printing.', icon: Wallet },
  { key: 'processing', label: 'Processing', description: 'Your PDFs are being printed.', icon: Printer },
  { key: 'ready_for_pickup', label: 'Ready for Pickup', description: 'Collect anytime 6 AM–12 midnight.', icon: PackageCheck },
  { key: 'collected', label: 'Collected', description: 'Order handed over. Thank you!', icon: Check },
]

interface StatusTimelineProps {
  status: OrderStatus
  cancelReason?: string
  compact?: boolean
}

export function StatusTimeline({ status, cancelReason, compact = false }: StatusTimelineProps) {
  const isCancelled = status === 'cancelled'
  const isRefundPending = status === 'refund_pending'

  if (isCancelled || isRefundPending) {
    return (
      <div
        className={`rounded-2xl border p-5 ${
          isRefundPending
            ? 'border-[#F2DCB0] bg-[#FDF4E3] text-[#7A500B]'
            : 'border-[#F5C6CE] bg-[#FCECEF] text-[#8E232D]'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isRefundPending ? 'bg-[#F8E5BF] text-[#8E5D0D]' : 'bg-[#F8D6DC] text-[#A62C37]'
            }`}
          >
            {isRefundPending ? (
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold">
              {isRefundPending ? 'Order Cancelled — Refund Pending' : 'Order Cancelled'}
            </h3>
            <p className="mt-1 text-sm opacity-90">
              {cancelReason || 'This order was cancelled before completion.'}
            </p>
            {isRefundPending && (
              <p className="mt-1.5 text-xs font-medium opacity-80">
                Refunds typically reflect within 3–5 business days once processed by the operator.
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  const activeIndex = MAIN_STEPS.findIndex((step) => step.key === status)

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {MAIN_STEPS.map((step, index) => {
          const completed = index < activeIndex || status === 'collected'
          const current = index === activeIndex && status !== 'collected'
          return (
            <div key={step.key} className="flex flex-1 flex-col gap-1.5">
              <div
                className={`h-2 rounded-full transition-all ${
                  completed
                    ? 'bg-gradient-to-r from-[#6575E8] to-[#A9A0F5]'
                    : current
                    ? 'bg-[#6575E8]/65'
                    : 'bg-[#E2E5F2]'
                }`}
              />
              <span
                className={`hidden text-[11px] font-semibold sm:block ${
                  completed || current ? 'text-[#4452C9]' : 'text-[#858BA0]'
                }`}
              >
                {step.label}
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <ol className="space-y-4">
      {MAIN_STEPS.map((step, index) => {
        const Icon = step.icon
        const completed = index < activeIndex || status === 'collected'
        const current = index === activeIndex && status !== 'collected'
        const isLast = index === MAIN_STEPS.length - 1

        return (
          <li key={step.key} className="relative flex gap-4">
            {!isLast && (
              <span
                className={`absolute top-10 left-[17px] h-[calc(100%-1.5rem)] w-0.5 rounded-full ${
                  index < activeIndex ? 'bg-[#6575E8]' : 'bg-[#E2E5F2]'
                }`}
                aria-hidden="true"
              />
            )}
            <div
              className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                completed
                  ? 'border-[#6575E8] bg-[#6575E8] text-white'
                  : current
                  ? 'border-[#6575E8] bg-[#ECEEFE] text-[#6575E8] ring-4 ring-[#6575E8]/15'
                  : 'border-[#D5DAEC] bg-white text-[#989FB4]'
              }`}
            >
              {completed ? (
                <Check className="h-4.5 w-4.5" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Icon className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div className="pb-1">
              <p
                className={`text-[15px] font-semibold ${
                  completed || current ? 'text-[#20243A]' : 'text-[#858BA0]'
                }`}
              >
                {step.label}
                {current && (
                  <span className="ml-2 rounded-full bg-[#ECEEFE] px-2.5 py-0.5 text-[11px] font-bold text-[#4452C9] uppercase">
                    Current
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-sm text-[#68708A]">{step.description}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
