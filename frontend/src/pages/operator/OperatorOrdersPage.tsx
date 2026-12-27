import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ClipboardList, Search } from 'lucide-react'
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
  type BackendOrderStatus,
  type OperatorOrderDetailResponseDto,
} from '../../lib/api'
import { formatCurrency, formatDateTime } from '../../lib/pricing'

export function OperatorOrdersPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<BackendOrderStatus | 'ALL'>('ALL')
  const [dateFilter, setDateFilter] = useState('')
  const [includeUnpaid, setIncludeUnpaid] = useState(false)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [rows, setRows] = useState<OperatorOrderDetailResponseDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    operatorApi
      .listOrders({
        q: search.trim() || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        date: dateFilter || undefined,
        includeUnpaid,
        page,
        size: 15,
      })
      .then((res) => {
        if (!cancelled) {
          setRows(res.content)
          setTotalPages(res.totalPages)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load orders.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [search, statusFilter, dateFilter, includeUnpaid, page])

  const columns: Column<OperatorOrderDetailResponseDto>[] = [
    {
      key: 'id',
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
      key: 'specs',
      header: 'Print Spec',
      render: (row) => (
        <p className="text-xs font-medium text-[#4F5670]">
          {row.documentCount} PDF · {row.colorMode === 'COLOR' ? 'Colour' : 'B&W'} ·{' '}
          {row.printSides === 'DOUBLE' ? 'Double' : 'Single'} · {row.copies}x
        </p>
      ),
    },
    {
      key: 'status',
      header: 'Order Status',
      render: (row) => <OrderStatusBadge status={mapBackendOrderStatus(row.orderStatus)} />,
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (row) => <PaymentStatusBadge status={mapBackendPaymentStatus(row.paymentStatus)} />,
    },
    {
      key: 'total',
      header: 'Total',
      className: 'text-right',
      render: (row) => (
        <span className="font-display font-extrabold text-[#20243A] tabular-nums">
          {formatCurrency(row.finalTotal)}
        </span>
      ),
    },
    {
      key: 'action',
      header: '',
      className: 'text-right',
      render: (row) => (
        <Link to={`/operator/orders/${row.orderCode}`}>
          <Button variant="sage" size="sm">
            Open
          </Button>
        </Link>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[#6575E8] uppercase">
          Order Management
        </p>
        <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#20243A]">
          Orders
        </h1>
        <p className="mt-1 text-sm text-[#68708A]">
          Paid orders appear in the printing queue by default. Search, filter, and open any order.
        </p>
      </div>

      <Card padding="md" className="space-y-3">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#68708A]" />
            <input
              type="search"
              placeholder="Search Order ID, customer, or mobile..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(0)
              }}
              className="h-10.5 w-full rounded-xl border border-[#DCE0EE] bg-white pr-3.5 pl-10 text-sm text-[#20243A] placeholder:text-[#858BA0] focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as BackendOrderStatus | 'ALL')
                setPage(0)
              }}
              className="h-10.5 w-full rounded-xl border border-[#DCE0EE] bg-white px-3.5 text-sm text-[#20243A] focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
              aria-label="Filter by status"
            >
              <option value="ALL">All statuses</option>
              <option value="PAID">Paid · Queued</option>
              <option value="PROCESSING">Processing</option>
              <option value="READY_FOR_PICKUP">Ready for Pickup</option>
              <option value="COLLECTED">Collected</option>
              <option value="AWAITING_PAYMENT">Awaiting Payment</option>
              <option value="REFUND_PENDING">Refund Pending</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value)
                setPage(0)
              }}
              className="h-10.5 w-full rounded-xl border border-[#DCE0EE] bg-white px-3.5 text-sm text-[#20243A] focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
              aria-label="Filter by date"
            />
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4F5670] cursor-pointer">
          <input
            type="checkbox"
            checked={includeUnpaid}
            onChange={(e) => {
              setIncludeUnpaid(e.target.checked)
              setPage(0)
            }}
            className="h-4 w-4 rounded border-[#C8CEEA] text-[#6575E8] focus:ring-[#6575E8]"
          />
          Include unpaid / awaiting-payment orders
        </label>
      </Card>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading orders..." />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowKey={(row) => row.orderCode}
            emptyState={
              <EmptyState
                icon={<ClipboardList className="h-6 w-6" />}
                title="No matching orders"
                description="Try clearing your search or status/date filters."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch('')
                      setStatusFilter('ALL')
                      setDateFilter('')
                      setIncludeUnpaid(false)
                      setPage(0)
                    }}
                  >
                    Reset Filters
                  </Button>
                }
              />
            }
            mobileCard={(row) => (
              <Card padding="sm" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-[#20243A]">{row.orderCode}</p>
                    <p className="text-xs text-[#68708A]">
                      {row.customerName || 'Customer'} · {row.customerMobile}
                    </p>
                  </div>
                  <OrderStatusBadge status={mapBackendOrderStatus(row.orderStatus)} />
                </div>
                <div className="flex items-center justify-between text-xs text-[#68708A]">
                  <span>{formatDateTime(row.createdAt)}</span>
                  <span className="font-display text-sm font-extrabold text-[#20243A] tabular-nums">
                    {formatCurrency(row.finalTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#ECEFF8] pt-2.5">
                  <PaymentStatusBadge status={mapBackendPaymentStatus(row.paymentStatus)} />
                  <Link to={`/operator/orders/${row.orderCode}`}>
                    <Button variant="sage" size="sm">
                      Open Workspace
                    </Button>
                  </Link>
                </div>
              </Card>
            )}
          />

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[#68708A]">
              <span>
                Page {page + 1} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
