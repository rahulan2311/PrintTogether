import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Download,
  FileText,
  PackageCheck,
  Play,
  XCircle,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import { StatusTimeline } from '../../components/ui/StatusTimeline'
import { PriceSummaryCard } from '../../components/PriceSummaryCard'
import { useAppState } from '../../context/AppStateContext'
import {
  ApiError,
  mapBackendOrderStatus,
  mapBackendPaymentStatus,
  operatorApi,
  type BackendOrderStatus,
  type OperatorOrderDetailResponseDto,
  type OrderDocumentResponseDto,
} from '../../lib/api'
import { formatDateTime, formatFileSize } from '../../lib/pricing'
import type { PriceBreakdown } from '../../types'

function toPriceBreakdown(order: OperatorOrderDetailResponseDto): PriceBreakdown {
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

export function OperatorOrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { showToast } = useAppState()

  const [order, setOrder] = useState<OperatorOrderDetailResponseDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)

  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [transitionNote, setTransitionNote] = useState('')
  const [pendingAction, setPendingAction] = useState<{
    next: BackendOrderStatus
    title: string
    description: string
    confirmLabel: string
    note: string
  } | null>(null)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    operatorApi
      .getOrder(id)
      .then((data) => {
        if (!cancelled) setOrder(data)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load order.')
          setOrder(null)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const downloadPdf = async (doc: OrderDocumentResponseDto) => {
    if (!order) return
    setDownloadingId(doc.id)
    try {
      const response = await fetch(operatorApi.downloadDocumentUrl(order.orderCode, doc.id), {
        credentials: 'include',
      })
      if (!response.ok) {
        throw new ApiError(response.status, `Download failed (${response.status}).`)
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = doc.originalFilename
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      showToast({
        variant: 'success',
        title: 'PDF downloaded',
        description: doc.originalFilename,
      })
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Download failed',
        description: err instanceof ApiError ? err.message : 'Could not download PDF.',
      })
    } finally {
      setDownloadingId(null)
    }
  }

  const handleTransition = async (next: BackendOrderStatus, note: string) => {
    if (!order) return
    setUpdating(true)
    try {
      const updated = await operatorApi.updateStatus(order.orderCode, next, note)
      setOrder(updated)
      showToast({
        variant: 'success',
        title: next === 'READY_FOR_PICKUP' ? 'Customer notified: Ready for Pickup' : 'Order status updated',
        description: `${order.orderCode} → ${note}`,
      })
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Status update failed',
        description: err instanceof ApiError ? err.message : 'Please try again.',
      })
    } finally {
      setUpdating(false)
    }
  }

  const handleConfirmCancel = async () => {
    if (!order) return
    setUpdating(true)
    try {
      const updated = await operatorApi.cancelOrder(order.orderCode, cancelReason.trim())
      setOrder(updated)
      setCancelOpen(false)
      setCancelReason('')
      showToast({
        variant: 'warning',
        title: 'Order cancelled',
        description:
          updated.orderStatus === 'REFUND_PENDING'
            ? 'Moved to Refund Pending because payment was verified.'
            : 'Order marked Cancelled.',
      })
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Cancellation failed',
        description: err instanceof ApiError ? err.message : 'Please try again.',
      })
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return <LoadingState label="Loading order workspace..." />
  }

  if (!order) {
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" />}
        title="Order not found"
        description={error || `No order found with ID "${id}".`}
        action={
          <Link to="/operator/orders">
            <Button>Back to Orders</Button>
          </Link>
        }
      />
    )
  }

  const isTerminal = ['COLLECTED', 'CANCELLED', 'REFUND_PENDING'].includes(order.orderStatus)

  return (
    <div className="space-y-6">
      <Link
        to="/operator/orders"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#68708A] hover:text-[#6575E8]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Orders
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#20243A]">
              {order.orderCode}
            </h1>
            <OrderStatusBadge status={mapBackendOrderStatus(order.orderStatus)} />
            <PaymentStatusBadge status={mapBackendPaymentStatus(order.paymentStatus)} />
          </div>
          <p className="mt-1 text-sm text-[#68708A]">
            Created {formatDateTime(order.createdAt)}
            {order.paymentMethod ? ` · Method: ${order.paymentMethod}` : ''}
            {order.providerPaymentId ? ` · Ref: ${order.providerPaymentId}` : ''}
          </p>
        </div>
      </div>

      {order.paymentStatus !== 'VERIFIED' && !isTerminal && (
        <div className="rounded-2xl border border-[#F2DCB0] bg-[#FDF4E3] p-4 text-sm text-[#8E5D0D]">
          <strong>Unpaid / Payment Pending:</strong> Do not begin printing until payment status is
          verified.
        </div>
      )}

      {/* Prominent Printing Workspace */}
      <Card padding="lg" className="border-[#C9CEF8] bg-[#F2EFFD]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#4452C9]">Printing Workspace</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4F5670]">
              Apply these <strong>common order-level preferences</strong> to every PDF below:
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#6575E8] border border-[#D5DAF2]">
                {order.colorMode === 'COLOR' ? 'Colour' : 'Black & White'}
              </span>
              <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#6575E8] border border-[#D5DAF2]">
                {order.printSides === 'DOUBLE' ? 'Double-sided' : 'Single-sided'}
              </span>
              <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#6575E8] border border-[#D5DAF2]">
                {order.pageSelection === 'ALL'
                  ? 'All pages'
                  : `Pages ${order.customPageRange}`}
              </span>
              <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#6575E8] border border-[#D5DAF2]">
                {order.copies} cop{order.copies === 1 ? 'y' : 'ies'}
              </span>
            </div>
          </div>

          {order.documents.length > 0 && (
            <Button
              variant="secondary"
              size="lg"
              leftIcon={<Download className="h-4.5 w-4.5" />}
              disabled={downloadingId !== null}
              onClick={async () => {
                for (const doc of order.documents) {
                  await downloadPdf(doc)
                }
              }}
            >
              Download All ({order.documents.length})
            </Button>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#D5DAF2] pt-4">
          {order.orderStatus === 'PAID' && (
            <Button
              size="lg"
              disabled={updating}
              leftIcon={<Play className="h-4 w-4" />}
              onClick={() =>
                setPendingAction({
                  next: 'PROCESSING',
                  title: 'Start processing this order?',
                  description: `Mark ${order.orderCode} as Processing so the customer knows printing has begun.`,
                  confirmLabel: 'Start Processing',
                  note: 'Started processing on Home Printer #1',
                })
              }
            >
              Start Processing
            </Button>
          )}
          {order.orderStatus === 'PROCESSING' && (
            <Button
              size="lg"
              disabled={updating}
              leftIcon={<PackageCheck className="h-4 w-4" />}
              onClick={() =>
                setPendingAction({
                  next: 'READY_FOR_PICKUP',
                  title: 'Mark order Ready for Pickup?',
                  description: `Confirm all PDFs for ${order.orderCode} are printed and bagged for home pickup.`,
                  confirmLabel: 'Mark Ready for Pickup',
                  note: 'Marked Ready for Pickup at desk',
                })
              }
            >
              Mark Ready for Pickup
            </Button>
          )}
          {order.orderStatus === 'READY_FOR_PICKUP' && (
            <Button
              size="lg"
              disabled={updating}
              leftIcon={<Check className="h-4 w-4" />}
              onClick={() =>
                setPendingAction({
                  next: 'COLLECTED',
                  title: 'Mark order Collected?',
                  description: `Confirm the customer has picked up ${order.orderCode}. This completes the order.`,
                  confirmLabel: 'Mark Collected',
                  note: 'Collected by customer',
                })
              }
            >
              Mark Collected
            </Button>
          )}

          {!isTerminal && (
            <Button
              variant="danger"
              size="lg"
              disabled={updating}
              leftIcon={<XCircle className="h-4 w-4" />}
              onClick={() => setCancelOpen(true)}
            >
              Cancel Order
            </Button>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card padding="md">
            <h2 className="text-base font-bold text-[#20243A]">Customer Information</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-[#F4F5FA] p-3.5">
                <dt className="text-xs text-[#68708A]">Customer Name</dt>
                <dd className="mt-0.5 font-bold text-[#20243A]">
                  {order.customerName || 'Customer'}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F4F5FA] p-3.5">
                <dt className="text-xs text-[#68708A]">Mobile Number</dt>
                <dd className="mt-0.5 font-bold text-[#20243A]">{order.customerMobile}</dd>
              </div>
            </dl>
          </Card>

          <Card padding="md">
            <h2 className="text-base font-bold text-[#20243A]">
              Uploaded PDFs ({order.documents.length})
            </h2>
            <ul className="mt-3 divide-y divide-[#ECEFF8]">
              {order.documents.map((doc) => (
                <li key={doc.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEEFE] text-[#6575E8]">
                      <FileText className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#20243A]">
                        {doc.originalFilename}
                      </p>
                      <p className="text-xs text-[#68708A]">
                        {formatFileSize(doc.sizeBytes)} · {doc.pageCount} source pages
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    loading={downloadingId === doc.id}
                    leftIcon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => downloadPdf(doc)}
                  >
                    Download
                  </Button>
                </li>
              ))}
            </ul>
          </Card>

          <Card padding="md">
            <h2 className="text-base font-bold text-[#20243A]">Order Timeline</h2>
            <div className="mt-4">
              <StatusTimeline
                status={mapBackendOrderStatus(order.orderStatus)}
                cancelReason={order.cancelReason ?? undefined}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <PriceSummaryCard summary={toPriceBreakdown(order)} title="Order Price Summary" />

          <Card padding="md">
            <h2 className="text-base font-bold text-[#20243A]">Audit History</h2>
            <p className="mt-0.5 text-xs text-[#68708A]">
              Status changes automatically sync to the customer&apos;s timeline.
            </p>
            <ul className="mt-3 space-y-3 text-xs">
              {order.statusHistory.map((ev, idx) => (
                <li key={`${ev.createdAt}-${idx}`} className="border-l-2 border-[#A9A0F5] pl-3">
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
        open={Boolean(pendingAction)}
        title={pendingAction?.title ?? 'Confirm status change'}
        description={
          pendingAction?.next === 'READY_FOR_PICKUP'
            ? `${pendingAction.description} The customer will receive an in-app Ready for Pickup notification immediately.`
            : (pendingAction?.description ?? '')
        }
        confirmLabel={pendingAction?.confirmLabel ?? 'Confirm'}
        confirmDisabled={updating}
        onCancel={() => {
          setPendingAction(null)
          setTransitionNote('')
        }}
        onConfirm={() => {
          if (pendingAction) {
            const action = pendingAction
            const finalNote = transitionNote.trim() || action.note
            setPendingAction(null)
            setTransitionNote('')
            void handleTransition(action.next, finalNote)
          }
        }}
      >
        <label htmlFor="detail-timeline-note" className="mb-1.5 block text-sm font-semibold text-[#20243A]">
          Timeline message for customer (optional)
        </label>
        <textarea
          id="detail-timeline-note"
          rows={2}
          maxLength={500}
          value={transitionNote}
          onChange={(e) => setTransitionNote(e.target.value)}
          placeholder={
            pendingAction?.next === 'READY_FOR_PICKUP'
              ? 'e.g., Bagged and ready at front gate desk.'
              : 'e.g., Started printing your PDFs.'
          }
          className="w-full rounded-xl border border-[#DCE0EE] bg-white p-3 text-sm text-[#20243A] focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this order?"
        description={
          order.paymentStatus === 'VERIFIED'
            ? 'Because payment is verified, this order will move to Refund Pending status.'
            : 'This order will be marked Cancelled.'
        }
        confirmLabel={updating ? 'Cancelling...' : 'Confirm Cancellation'}
        variant="danger"
        confirmDisabled={updating || cancelReason.trim().length < 5}
        onCancel={() => {
          setCancelOpen(false)
          setCancelReason('')
        }}
        onConfirm={() => void handleConfirmCancel()}
      >
        <label htmlFor="cancel-reason" className="mb-1.5 block text-sm font-semibold text-[#20243A]">
          Cancellation reason (required)
        </label>
        <textarea
          id="cancel-reason"
          rows={3}
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="e.g., Customer requested cancellation before printing."
          className="w-full rounded-xl border border-[#DCE0EE] p-3 text-sm focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
        />
      </ConfirmDialog>
    </div>
  )
}
