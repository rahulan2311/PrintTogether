import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Check,
  Clock,
  ExternalLink,
  PackageCheck,
  Play,
  Printer,
  RefreshCw,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge, PaymentStatusBadge } from '../../components/ui/Badge'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { LoadingState } from '../../components/ui/LoadingState'
import { StatusTimeline } from '../../components/ui/StatusTimeline'
import { useAppState } from '../../context/AppStateContext'
import {
  ApiError,
  mapBackendOrderStatus,
  mapBackendPaymentStatus,
  operatorApi,
  type BackendOrderStatus,
  type OperatorOrderDetailResponseDto,
} from '../../lib/api'
import { formatCurrency, formatDateTime } from '../../lib/pricing'

interface PendingTransition {
  order: OperatorOrderDetailResponseDto
  next: BackendOrderStatus
  title: string
  description: string
  confirmLabel: string
  note: string
}

export function OperatorQueuePage() {
  const { showToast } = useAppState()
  const [orders, setOrders] = useState<OperatorOrderDetailResponseDto[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [updatingCode, setUpdatingCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingTransition | null>(null)
  const [transitionNote, setTransitionNote] = useState('')
  const [mobileLane, setMobileLane] = useState<'PAID' | 'PROCESSING' | 'READY_FOR_PICKUP'>('PAID')

  const loadQueue = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const res = await operatorApi.listOrders({ size: 100, includeUnpaid: false })
      setOrders(
        res.content.filter((o) =>
          ['PAID', 'PROCESSING', 'READY_FOR_PICKUP'].includes(o.orderStatus)
        )
      )
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load active print queue.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void loadQueue(false)
  }, [loadQueue])

  const executeTransition = async (item: PendingTransition, customNote: string) => {
    setUpdatingCode(item.order.orderCode)
    const finalNote = customNote.trim() || item.note
    try {
      await operatorApi.updateStatus(item.order.orderCode, item.next, finalNote)
      showToast({
        variant: 'success',
        title: item.next === 'READY_FOR_PICKUP' ? 'Customer notified: Ready for Pickup' : 'Status updated',
        description: `${item.order.orderCode} → ${item.confirmLabel}`,
      })
      await loadQueue(true)
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not update status',
        description: err instanceof ApiError ? err.message : 'Please try again.',
      })
    } finally {
      setUpdatingCode(null)
    }
  }

  const paidQueue = orders.filter((o) => o.orderStatus === 'PAID')
  const processingQueue = orders.filter((o) => o.orderStatus === 'PROCESSING')
  const readyQueue = orders.filter((o) => o.orderStatus === 'READY_FOR_PICKUP')

  if (loading) {
    return <LoadingState label="Loading remaining process timeline..." />
  }

  const renderLane = (
    laneKey: 'PAID' | 'PROCESSING' | 'READY_FOR_PICKUP',
    title: string,
    subtitle: string,
    icon: typeof Clock,
    toneClass: string,
    items: OperatorOrderDetailResponseDto[],
    nextAction: {
      status: BackendOrderStatus
      label: string
      icon: typeof Play
      note: string
      confirmTitle: string
    }
  ) => {
    const LaneIcon = icon
    const ActionIcon = nextAction.icon
    return (
      <section className={`space-y-3 ${mobileLane === laneKey ? 'block' : 'hidden lg:block'}`}>
        <div className="flex items-center justify-between rounded-2xl border border-[#E6E9F4] bg-white px-4 py-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneClass}`}>
              <LaneIcon className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#20243A]">{title}</h2>
              <p className="text-xs text-[#68708A]">{subtitle}</p>
            </div>
          </div>
          <Badge variant="blue">{items.length}</Badge>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D5DAEC] bg-white/60 px-4 py-10 text-center text-xs text-[#68708A]">
            No orders in this step right now.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((order) => (
              <Card key={order.orderCode} padding="md" className="space-y-3.5 bg-white">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/operator/orders/${order.orderCode}`}
                      className="font-display text-base font-extrabold text-[#6575E8] hover:underline"
                    >
                      {order.orderCode}
                    </Link>
                    <p className="mt-0.5 text-xs font-medium text-[#20243A]">
                      {order.customerName || 'Customer'} · {order.customerMobile}
                    </p>
                  </div>
                  <span className="font-display text-base font-extrabold text-[#20243A] tabular-nums">
                    {formatCurrency(order.finalTotal)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-lg bg-[#F4F5FA] px-2.5 py-1 text-[#4F5670]">
                    {order.documentCount} PDF{order.documentCount === 1 ? '' : 's'}
                  </span>
                  <span className="rounded-lg bg-[#ECEEFE] px-2.5 py-1 text-[#4452C9]">
                    {order.colorMode === 'COLOR' ? 'Colour' : 'B&W'}
                  </span>
                  <span className="rounded-lg bg-[#F4F5FA] px-2.5 py-1 text-[#4F5670]">
                    {order.printSides === 'DOUBLE' ? 'Double-sided' : 'Single-sided'}
                  </span>
                  <span className="rounded-lg bg-[#F4F5FA] px-2.5 py-1 text-[#4F5670]">
                    {order.copies}x
                  </span>
                </div>

                <div className="rounded-xl bg-[#F4F5FA] p-2.5">
                  <StatusTimeline status={mapBackendOrderStatus(order.orderStatus)} compact />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-[#68708A]">
                  <span>{formatDateTime(order.createdAt)}</span>
                  <PaymentStatusBadge status={mapBackendPaymentStatus(order.paymentStatus)} />
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#ECEFF8] pt-3">
                  <Button
                    size="sm"
                    fullWidth
                    loading={updatingCode === order.orderCode}
                    leftIcon={<ActionIcon className="h-3.5 w-3.5" />}
                    onClick={() =>
                      setPending({
                        order,
                        next: nextAction.status,
                        title: nextAction.confirmTitle,
                        description: `Move ${order.orderCode} (${order.customerName || 'Customer'}) to ${nextAction.label}?`,
                        confirmLabel: nextAction.label,
                        note: nextAction.note,
                      })
                    }
                  >
                    {nextAction.label}
                  </Button>
                  <Link to={`/operator/orders/${order.orderCode}`} className="w-full">
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    >
                      Open Workspace &amp; PDFs
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[#6575E8] uppercase">
            Active Pipeline
          </p>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#20243A]">
            Remaining Process Timeline
          </h1>
          <p className="mt-1 text-sm text-[#68708A]">
            Step-by-step live queue of paid orders waiting to be printed, packed, or collected.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          loading={refreshing}
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadQueue(true)}
        >
          Refresh Queue
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Compact Stage Summary Strip (always 3 columns, acts as mobile lane tabs) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { key: 'PAID' as const, label: 'Waiting', count: paidQueue.length, color: 'text-[#8E5D0D]' },
          { key: 'PROCESSING' as const, label: 'Printing', count: processingQueue.length, color: 'text-[#6575E8]' },
          { key: 'READY_FOR_PICKUP' as const, label: 'Ready', count: readyQueue.length, color: 'text-[#2A358A]' },
        ].map((tab) => {
          const active = mobileLane === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMobileLane(tab.key)}
              className={`rounded-2xl border p-3 text-left transition-all cursor-pointer sm:flex sm:items-center sm:justify-between sm:p-4 ${
                active
                  ? 'border-[#6575E8] bg-[#ECEEFE] ring-2 ring-[#6575E8]/15 lg:border-[#E6E9F4] lg:bg-white lg:ring-0'
                  : 'border-[#E6E9F4] bg-white'
              }`}
            >
              <span className="block text-[11px] font-semibold text-[#68708A] sm:text-xs">
                {tab.label}
              </span>
              <span className={`font-display mt-0.5 block text-xl font-extrabold tabular-nums sm:mt-0 sm:text-2xl ${tab.color}`}>
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
        {renderLane(
          'PAID',
          'Paid · Waiting',
          'Ready to download & start printing',
          Clock,
          'bg-[#FDF4E3] text-[#8E5D0D]',
          paidQueue,
          {
            status: 'PROCESSING',
            label: 'Start Processing',
            icon: Play,
            note: 'Started processing from Queue Timeline',
            confirmTitle: 'Start printing this order?',
          }
        )}

        {renderLane(
          'PROCESSING',
          'Processing',
          'Currently printing on home desk',
          Printer,
          'bg-[#ECEEFE] text-[#6575E8]',
          processingQueue,
          {
            status: 'READY_FOR_PICKUP',
            label: 'Mark Ready',
            icon: PackageCheck,
            note: 'Marked Ready for Pickup from Queue Timeline',
            confirmTitle: 'Mark order Ready for Pickup?',
          }
        )}

        {renderLane(
          'READY_FOR_PICKUP',
          'Ready for Pickup',
          'Bagged & waiting for customer',
          PackageCheck,
          'bg-[#E6ECFF] text-[#2A358A]',
          readyQueue,
          {
            status: 'COLLECTED',
            label: 'Mark Collected',
            icon: Check,
            note: 'Marked Collected from Queue Timeline',
            confirmTitle: 'Confirm customer collected order?',
          }
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.title ?? 'Confirm status change'}
        description={
          pending?.next === 'READY_FOR_PICKUP'
            ? `${pending.description} The customer will immediately see an in-app Ready for Pickup notification.`
            : (pending?.description ?? '')
        }
        confirmLabel={pending?.confirmLabel ?? 'Confirm'}
        confirmDisabled={Boolean(updatingCode)}
        onCancel={() => {
          setPending(null)
          setTransitionNote('')
        }}
        onConfirm={() => {
          if (pending) {
            const item = pending
            const noteText = transitionNote
            setPending(null)
            setTransitionNote('')
            void executeTransition(item, noteText)
          }
        }}
      >
        <label htmlFor="queue-timeline-note" className="mb-1.5 block text-sm font-semibold text-[#20243A]">
          Timeline message for customer (optional)
        </label>
        <textarea
          id="queue-timeline-note"
          rows={2}
          maxLength={500}
          value={transitionNote}
          onChange={(e) => setTransitionNote(e.target.value)}
          placeholder={
            pending?.next === 'READY_FOR_PICKUP'
              ? 'e.g., Printed, stapled, and waiting at the front gate desk.'
              : 'e.g., Printing started — will update once ready.'
          }
          className="w-full rounded-xl border border-[#DCE0EE] bg-white p-3 text-sm text-[#20243A] focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
        />
      </ConfirmDialog>
    </div>
  )
}
