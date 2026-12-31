import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, Lock, MapPin, PackageCheck, XCircle } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge'
import { StatusTimeline } from '../../components/ui/StatusTimeline'
import { PriceSummaryCard } from '../../components/PriceSummaryCard'
import { useAppState } from '../../context/AppStateContext'
import {
  ApiError,
  mapBackendOrderStatus,
  mapBackendPaymentStatus,
  ordersApi,
  type OrderDetailResponseDto,
} from '../../lib/api'
import { formatDateTime, formatFileSize } from '../../lib/pricing'
import type { PriceBreakdown } from '../../types'

function toPriceBreakdown(order: OrderDetailResponseDto): PriceBreakdown {
  return {
    documentCount: order.documentCount,
    totalSourcePages: order.totalSourcePages,
    selectedPagesPerDocument: order.selectedPagesTotal,
    selectedPagesTotal: order.selectedPagesTotal,
    copies: order.copies,
    colorMode: order.colorMode === 'COLOR' ? 'color' : 'bw',
    sides: order.printSides === 'DOUBLE' ? 'double' : 'single',
    ratePerSide: order.ratePerSide,
    printedSides: order.printedSides,
    estimatedSheets: order.estimatedSheets,
    subtotal: order.subtotal,
    minimumOrderAmount: 10,
    minimumOrderAdjustment: order.minimumOrderAdjustment,
    meetsMinimum: order.subtotal >= 10,
    finalTotal: order.finalTotal,
    rangeError: null,
  }
}

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { showToast } = useAppState()
  const [order, setOrder] = useState<OrderDetailResponseDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }
    let cancelled = false
    const fetchOrder = (initial: boolean) => {
      if (initial) {
        setLoading(true)
        setError(null)
      }
      ordersApi
        .get(id)
        .then((data) => {
          if (!cancelled) setOrder(data)
        })
        .catch((err) => {
          if (!cancelled && initial) {
            setError(err instanceof ApiError ? err.message : 'Unable to load order details.')
            setOrder(null)
          }
        })
        .finally(() => {
          if (!cancelled && initial) setLoading(false)
        })
    }
    fetchOrder(true)
    const interval = window.setInterval(() => fetchOrder(false), 15000)
    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [id])

  const handleConfirmCancel = async () => {
    if (!order) return
    setCancelling(true)
    try {
      const updated = await ordersApi.cancel(order.orderCode, cancelReason.trim())
      setOrder(updated)
      setCancelOpen(false)
      setCancelReason('')
      showToast({
        variant: 'warning',
        title: 'Order cancelled',
        description:
          updated.orderStatus === 'REFUND_PENDING'
            ? 'Your paid order has been moved to Refund Pending.'
            : 'Order cancelled successfully.',
      })
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not cancel order',
        description: err instanceof ApiError ? err.message : 'Please try again.',
      })
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <LoadingState label="Loading order details..." />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Order not found"
          description={error || `We couldn't find an order with ID "${id}".`}
          action={
            <Link to="/dashboard">
              <Button>Back to My Orders</Button>
            </Link>
          }
        />
      </div>
    )
  }

  const revealPickup = Boolean(order.privatePickupAddress)
  const canCancel = ['AWAITING_PAYMENT', 'PAID'].includes(order.orderStatus)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#68708A] hover:text-[#6575E8]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to My Orders
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#20243A]">
            {order.orderCode}
          </h1>
          <p className="mt-1 text-sm text-[#68708A]">
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-[#E6E9F4] bg-white px-3.5 py-2 glass">
            <span className="block text-[10px] font-bold tracking-wider text-[#68708A] uppercase">
              Order Status
            </span>
            <div className="mt-1">
              <OrderStatusBadge status={mapBackendOrderStatus(order.orderStatus)} />
            </div>
          </div>
          <div className="rounded-xl border border-[#E6E9F4] bg-white px-3.5 py-2 glass">
            <span className="block text-[10px] font-bold tracking-wider text-[#68708A] uppercase">
              Payment Status
            </span>
            <div className="mt-1">
              <PaymentStatusBadge status={mapBackendPaymentStatus(order.paymentStatus)} />
            </div>
          </div>
          {canCancel && (
            <Button
              variant="danger"
              size="sm"
              leftIcon={<XCircle className="h-4 w-4" />}
              onClick={() => setCancelOpen(true)}
            >
              Cancel
            </Button>
          )}
        </div>
      </div>

      {order.orderStatus === 'READY_FOR_PICKUP' && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#C9CEF8] bg-[#ECEEFE] p-4 text-sm text-[#2A358A]">
          <PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#4452C9]" aria-hidden="true" />
          <div>
            <p className="font-bold">Your order is Ready for Pickup!</p>
            <p className="mt-0.5 text-xs">
              Collect anytime during {order.businessHours}. Check the Home Pickup Point card below for exact pickup details.
            </p>
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card padding="lg">
            <h2 className="text-base font-bold text-[#20243A]">Order Tracking</h2>
            <p className="mt-1 text-xs text-[#68708A]">
              No pickup time slot required. Collect anytime during {order.businessHours} once Ready for Pickup.
            </p>
            <div className="mt-6">
              <StatusTimeline
                status={mapBackendOrderStatus(order.orderStatus)}
                cancelReason={order.cancelReason ?? undefined}
              />
            </div>
          </Card>

          <Card padding="md">
            <h2 className="text-base font-bold text-[#20243A]">
              Uploaded PDFs ({order.documents.length})
            </h2>
            <ul className="mt-3 divide-y divide-[#ECEFF8]">
              {order.documents.map((doc) => (
                <li key={doc.id} className="flex items-center gap-3 py-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEEFE] text-[#6575E8]">
                    <FileText className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#20243A]">
                      {doc.originalFilename}
                    </p>
                    <p className="text-xs text-[#68708A]">
                      {formatFileSize(doc.sizeBytes)} · {doc.pageCount} pages
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card padding="md">
            <div className="flex items-center gap-2">
              {revealPickup ? (
                <MapPin className="h-4.5 w-4.5 text-[#6575E8]" aria-hidden="true" />
              ) : (
                <Lock className="h-4.5 w-4.5 text-[#68708A]" aria-hidden="true" />
              )}
              <h2 className="text-base font-bold text-[#20243A]">Home Pickup Point</h2>
            </div>
            {revealPickup ? (
              <div className="mt-3 rounded-xl border border-[#CBD2FA] bg-[#ECEEFE] p-4 text-sm text-[#2A358A]">
                <p className="font-bold">{order.privatePickupAddress}</p>
                {order.privatePickupInstructions && (
                  <p className="mt-1 text-xs leading-relaxed">
                    {order.privatePickupInstructions}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-[#E6E9F4] bg-[#F4F5FA] p-4 text-sm text-[#4F5670]">
                <p className="font-semibold text-[#20243A]">{order.publicPickupArea}</p>
                <p className="mt-1 text-xs text-[#68708A]">
                  Exact pickup address and gate instructions are revealed only after confirmed payment.
                </p>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <PriceSummaryCard summary={toPriceBreakdown(order)} title="Order Price Summary" />

          <Card padding="md">
            <h2 className="text-base font-bold text-[#20243A]">Status History</h2>
            <ul className="mt-4 space-y-3 text-xs">
              {order.statusHistory.map((ev, idx) => (
                <li key={`${ev.createdAt}-${idx}`} className="border-l-2 border-[#A9A0F5] pl-3.5">
                  <p className="font-semibold text-[#20243A]">{ev.note}</p>
                  <p className="mt-0.5 text-[#68708A]">
                    {formatDateTime(ev.createdAt)} · {ev.actorRole}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this order?"
        description={
          order.paymentStatus === 'VERIFIED'
            ? 'Because payment is verified, cancelling will move this order to Refund Pending.'
            : 'This unpaid order will be marked Cancelled.'
        }
        confirmLabel={cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
        variant="danger"
        confirmDisabled={cancelling || cancelReason.trim().length < 5}
        onCancel={() => {
          setCancelOpen(false)
          setCancelReason('')
        }}
        onConfirm={handleConfirmCancel}
      >
        <label
          htmlFor="customer-cancel-reason"
          className="mb-1.5 block text-sm font-semibold text-[#20243A]"
        >
          Reason for cancellation (required)
        </label>
        <textarea
          id="customer-cancel-reason"
          rows={3}
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="e.g., Uploaded wrong PDF file."
          className="w-full rounded-xl border border-[#DCE0EE] p-3 text-sm focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
        />
      </ConfirmDialog>
    </div>
  )
}
