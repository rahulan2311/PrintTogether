import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarDays,
  CreditCard,
  History,
  IndianRupee,
  RefreshCw,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge'
import {
  ApiError,
  mapBackendOrderStatus,
  mapBackendPaymentStatus,
  operatorApi,
  type BackendPaymentStatus,
  type OperatorOrderDetailResponseDto,
} from '../../lib/api'
import { formatCurrency, formatDateTime } from '../../lib/pricing'

interface TimelineEntry {
  key: string
  orderCode: string
  customerName: string
  timestamp: string
  note: string
  actorRole: string
  orderStatus: OperatorOrderDetailResponseDto['orderStatus']
  finalTotal: number
}

function getTodayIsoDate(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function OperatorPaymentsPage() {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIsoDate())
  const [paymentFilter, setPaymentFilter] = useState<BackendPaymentStatus | 'ALL'>('ALL')
  const [orders, setOrders] = useState<OperatorOrderDetailResponseDto[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const res = await operatorApi.listOrders({
        date: selectedDate || undefined,
        includeUnpaid: true,
        size: 100,
      })
      setOrders(res.content)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load payments and day history.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [selectedDate])

  useEffect(() => {
    void loadData(false)
  }, [loadData])

  const filteredPayments = useMemo(() => {
    if (paymentFilter === 'ALL') return orders
    return orders.filter((o) => o.paymentStatus === paymentFilter)
  }, [orders, paymentFilter])

  const verifiedOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'VERIFIED'),
    [orders]
  )
  const pendingOrFailedOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'PENDING' || o.paymentStatus === 'FAILED'),
    [orders]
  )
  const refundPendingOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'REFUND_PENDING'),
    [orders]
  )
  const verifiedTotal = useMemo(
    () => verifiedOrders.reduce((sum, o) => sum + Number(o.finalTotal || 0), 0),
    [verifiedOrders]
  )

  const dayTimeline = useMemo<TimelineEntry[]>(() => {
    const entries: TimelineEntry[] = []
    for (const order of orders) {
      for (let i = 0; i < order.statusHistory.length; i++) {
        const ev = order.statusHistory[i]
        entries.push({
          key: `${order.orderCode}-${ev.createdAt}-${i}`,
          orderCode: order.orderCode,
          customerName: order.customerName || 'Customer',
          timestamp: ev.createdAt,
          note: ev.note,
          actorRole: ev.actorRole,
          orderStatus: ev.toStatus,
          finalTotal: order.finalTotal,
        })
      }
    }
    return entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }, [orders])

  const columns: Column<OperatorOrderDetailResponseDto>[] = [
    {
      key: 'order',
      header: 'Order ID',
      render: (row) => (
        <Link
          to={`/operator/orders/${row.orderCode}`}
          className="font-display font-bold text-[#6575E8] hover:underline"
        >
          {row.orderCode}
        </Link>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="font-semibold text-[#20243A]">{row.customerName || 'Customer'}</p>
          <p className="text-xs text-[#68708A]">{row.customerMobile}</p>
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Method / Ref',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-[#20243A]">{row.paymentMethod || row.paymentProvider || '—'}</p>
          <p className="font-mono text-[11px] text-[#68708A]">{row.providerPaymentId || 'Not paid yet'}</p>
        </div>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment',
      render: (row) => <PaymentStatusBadge status={mapBackendPaymentStatus(row.paymentStatus)} />,
    },
    {
      key: 'orderStatus',
      header: 'Order',
      render: (row) => <OrderStatusBadge status={mapBackendOrderStatus(row.orderStatus)} />,
    },
    {
      key: 'time',
      header: 'Time',
      render: (row) => (
        <span className="text-xs text-[#68708A] whitespace-nowrap">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      className: 'text-right',
      render: (row) => (
        <span className="font-display font-extrabold text-[#20243A] tabular-nums">
          {formatCurrency(row.finalTotal)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[#6575E8] uppercase">
            End-of-Day Ledger
          </p>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#20243A]">
            Payments &amp; Day History
          </h1>
          <p className="mt-1 text-sm text-[#68708A]">
            Review recent payments and chronological activity for closing out the day.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
          <div className="inline-flex flex-1 items-center gap-2 rounded-xl border border-[#DCE0EE] bg-white px-3 py-1.5 sm:flex-none">
            <CalendarDays className="h-4 w-4 shrink-0 text-[#6575E8]" aria-hidden="true" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Select day"
              className="w-full text-sm font-medium text-[#20243A] focus:outline-none"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedDate('')}
          >
            All Days
          </Button>
          <Button
            variant="outline"
            size="sm"
            loading={refreshing}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadData(true)}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* End-of-Day Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card padding="sm" className="border-[#C9CEF8] bg-[#ECEEFE] sm:p-5">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-[#4452C9] sm:text-xs">
            <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
            Verified Total
          </p>
          <p className="font-display mt-1.5 text-2xl font-extrabold text-[#4452C9] tabular-nums sm:mt-2 sm:text-3xl">
            {formatCurrency(verifiedTotal)}
          </p>
        </Card>
        <Card padding="sm" className="bg-white sm:p-5">
          <p className="text-[11px] font-semibold text-[#68708A] sm:text-xs">Verified Payments</p>
          <p className="font-display mt-1.5 text-2xl font-extrabold text-[#20243A] tabular-nums sm:mt-2 sm:text-3xl">
            {verifiedOrders.length}
          </p>
        </Card>
        <Card padding="sm" className="bg-white sm:p-5">
          <p className="text-[11px] font-semibold text-[#68708A] sm:text-xs">Pending / Failed</p>
          <p className="font-display mt-1.5 text-2xl font-extrabold text-[#8E5D0D] tabular-nums sm:mt-2 sm:text-3xl">
            {pendingOrFailedOrders.length}
          </p>
        </Card>
        <Card padding="sm" className="bg-white sm:p-5">
          <p className="text-[11px] font-semibold text-[#68708A] sm:text-xs">Refund Pending</p>
          <p className="font-display mt-1.5 text-2xl font-extrabold text-[#C63641] tabular-nums sm:mt-2 sm:text-3xl">
            {refundPendingOrders.length}
          </p>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#20243A]">
          <CreditCard className="h-4.5 w-4.5 text-[#6575E8]" aria-hidden="true" />
          Recent Payments ({filteredPayments.length})
        </h2>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as BackendPaymentStatus | 'ALL')}
          aria-label="Filter by payment status"
          className="h-10 rounded-xl border border-[#DCE0EE] bg-white px-3 text-sm text-[#20243A] focus:border-[#6575E8] focus:outline-none"
        >
          <option value="ALL">All payment statuses</option>
          <option value="VERIFIED">Verified</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUND_PENDING">Refund Pending</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading payments and day history..." />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={filteredPayments}
            getRowKey={(row) => row.orderCode}
            emptyState={
              <EmptyState
                icon={<CreditCard className="h-6 w-6" />}
                title="No payments for this view"
                description="Select another date or click All Days to inspect previous payments."
              />
            }
            mobileCard={(row) => (
              <Card padding="sm" className="space-y-2.5 bg-white">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/operator/orders/${row.orderCode}`}
                      className="font-display text-sm font-bold text-[#6575E8] hover:underline"
                    >
                      {row.orderCode}
                    </Link>
                    <p className="text-xs text-[#68708A]">
                      {row.customerName || 'Customer'} · {row.customerMobile}
                    </p>
                  </div>
                  <span className="font-display text-sm font-extrabold text-[#20243A] tabular-nums">
                    {formatCurrency(row.finalTotal)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PaymentStatusBadge status={mapBackendPaymentStatus(row.paymentStatus)} />
                  <OrderStatusBadge status={mapBackendOrderStatus(row.orderStatus)} />
                </div>
                <p className="font-mono text-[11px] text-[#68708A]">
                  {row.paymentMethod || row.paymentProvider || '—'} ·{' '}
                  {row.providerPaymentId || 'Not paid yet'}
                </p>
              </Card>
            )}
          />

          {/* Chronological Day History Timeline */}
          <Card padding="lg" className="bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-[#ECEFF8] pb-4">
              <div className="flex items-center gap-2">
                <History className="h-4.5 w-4.5 text-[#6575E8]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#20243A]">
                  {selectedDate ? `Activity Timeline (${selectedDate})` : 'Activity Timeline (Recent)'}
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#68708A]">
                {dayTimeline.length} event{dayTimeline.length === 1 ? '' : 's'}
              </span>
            </div>

            {dayTimeline.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#68708A]">
                No order activity recorded for this day.
              </p>
            ) : (
              <ol className="mt-5 space-y-4">
                {dayTimeline.map((entry) => (
                  <li key={entry.key} className="relative flex gap-3.5 border-l-2 border-[#C9CEF8] pl-4">
                    <span
                      className="mt-1 -ml-[21px] h-2.5 w-2.5 shrink-0 rounded-full bg-[#6575E8] ring-4 ring-[#ECEEFE]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/operator/orders/${entry.orderCode}`}
                            className="font-display text-sm font-bold text-[#6575E8] hover:underline"
                          >
                            {entry.orderCode}
                          </Link>
                          <OrderStatusBadge status={mapBackendOrderStatus(entry.orderStatus)} />
                          <span className="text-xs text-[#68708A]">· {entry.customerName}</span>
                        </div>
                        <span className="text-xs font-semibold text-[#68708A] tabular-nums">
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#20243A]">{entry.note}</p>
                      <p className="mt-0.5 text-[11px] font-medium text-[#68708A]">
                        Actor: {entry.actorRole} · Order total: {formatCurrency(entry.finalTotal)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
