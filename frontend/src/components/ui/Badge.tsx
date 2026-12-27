import type { ReactNode } from 'react'
import type { OrderStatus, PaymentStatus } from '../../types'

type BadgeVariant = 'neutral' | 'forest' | 'sage' | 'green' | 'amber' | 'red' | 'blue' | 'indigo' | 'slate'

interface BadgeProps {
  variant?: BadgeVariant
  dot?: boolean
  children: ReactNode
  className?: string
}

const badgeStyles: Record<BadgeVariant, { wrap: string; dot: string }> = {
  neutral: { wrap: 'bg-white/80 text-[#4F5670] border-[#DCE0EE]', dot: 'bg-[#858BA0]' },
  slate: { wrap: 'bg-[#F0F2F8] text-[#4F5670] border-[#DCE0EE]', dot: 'bg-[#858BA0]' },
  forest: { wrap: 'bg-[#ECEEFE] text-[#4452C9] border-[#D2D8FA]', dot: 'bg-[#6575E8]' },
  sage: { wrap: 'bg-[#F2EFFD] text-[#5B4EC4] border-[#DCD6FA]', dot: 'bg-[#A9A0F5]' },
  blue: { wrap: 'bg-[#E9F2FD] text-[#24599B] border-[#C9DDF8]', dot: 'bg-[#3B82F6]' },
  indigo: { wrap: 'bg-[#ECEEFE] text-[#4452C9] border-[#D2D8FA]', dot: 'bg-[#6575E8]' },
  green: { wrap: 'bg-[#E7F4F6] text-[#1A6270] border-[#C2E2E8]', dot: 'bg-[#2890A2]' },
  amber: { wrap: 'bg-[#FDF4E3] text-[#8E5D0D] border-[#F2DCB0]', dot: 'bg-[#D6921F]' },
  red: { wrap: 'bg-[#FCECEF] text-[#A62C37] border-[#F5C6CE]', dot: 'bg-[#D64550]' },
}

export function Badge({ variant = 'neutral', dot = false, children, className = '' }: BadgeProps) {
  const styles = badgeStyles[variant]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap ${styles.wrap} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />}
      {children}
    </span>
  )
}

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  awaiting_payment: { label: 'Awaiting Payment', variant: 'amber' },
  paid: { label: 'Paid · Queued', variant: 'blue' },
  processing: { label: 'Processing', variant: 'indigo' },
  ready_for_pickup: { label: 'Ready for Pickup', variant: 'green' },
  collected: { label: 'Collected', variant: 'slate' },
  cancelled: { label: 'Cancelled', variant: 'red' },
  refund_pending: { label: 'Refund Pending', variant: 'amber' },
}

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Payment Pending', variant: 'amber' },
  verified: { label: 'Paid', variant: 'blue' },
  failed: { label: 'Failed', variant: 'red' },
  refund_pending: { label: 'Refund Pending', variant: 'amber' },
  refunded: { label: 'Refunded', variant: 'slate' },
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status]
  return <Badge variant={meta.variant} dot>{meta.label}</Badge>
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status]
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}
