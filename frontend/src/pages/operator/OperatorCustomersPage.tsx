import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Search, Users } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import { Modal } from '../../components/ui/Modal'
import { OrderStatusBadge } from '../../components/ui/Badge'
import {
  ApiError,
  mapBackendOrderStatus,
  operatorApi,
  type OperatorCustomerDetailResponseDto,
  type OperatorCustomerSummaryResponseDto,
} from '../../lib/api'
import { formatCurrency, formatDateTime } from '../../lib/pricing'

export function OperatorCustomersPage() {
  const [search, setSearch] = useState('')
  const [customers, setCustomers] = useState<OperatorCustomerSummaryResponseDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<OperatorCustomerDetailResponseDto | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    operatorApi
      .listCustomers(search.trim() || undefined)
      .then((data) => {
        if (!cancelled) setCustomers(data)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load customers.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [search])

  const openCustomerDetail = async (customerId: number) => {
    setDetailLoading(true)
    try {
      const detail = await operatorApi.getCustomer(customerId)
      setSelected(detail)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load customer details.')
    } finally {
      setDetailLoading(false)
    }
  }

  const columns: Column<OperatorCustomerSummaryResponseDto>[] = [
    {
      key: 'name',
      header: 'Customer',
      render: (c) => (
        <div>
          <p className="font-semibold text-[#20243A]">{c.fullName || 'Customer'}</p>
          <p className="text-xs text-[#68708A]">#{c.id}</p>
        </div>
      ),
    },
    {
      key: 'mobile',
      header: 'Mobile',
      render: (c) => <span className="text-[#4F5670]">{c.mobile}</span>,
    },
    {
      key: 'orders',
      header: 'Orders',
      render: (c) => (
        <span className="font-semibold text-[#20243A] tabular-nums">{c.totalOrders}</span>
      ),
    },
    {
      key: 'spent',
      header: 'Verified Spent',
      render: (c) => (
        <span className="font-display font-bold text-[#6575E8] tabular-nums">
          {formatCurrency(c.totalVerifiedSpent)}
        </span>
      ),
    },
    {
      key: 'joined',
      header: 'Joined',
      render: (c) => <span className="text-xs text-[#68708A]">{formatDateTime(c.createdAt)}</span>,
    },
    {
      key: 'action',
      header: '',
      className: 'text-right',
      render: (c) => (
        <Button variant="sage" size="sm" onClick={() => void openCustomerDetail(c.id)}>
          Details
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[#6575E8] uppercase">Directory</p>
        <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#20243A]">
          Customers
        </h1>
        <p className="mt-1 text-sm text-[#68708A]">
          Browse registered customers and inspect their order history.
        </p>
      </div>

      <Card padding="md">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#68708A]" />
          <input
            type="search"
            placeholder="Search name or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10.5 w-full rounded-xl border border-[#DCE0EE] bg-white pr-3.5 pl-10 text-sm text-[#20243A] placeholder:text-[#858BA0] focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
          />
        </div>
      </Card>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading customers..." />
      ) : (
        <DataTable
          columns={columns}
          rows={customers}
          getRowKey={(c) => String(c.id)}
          emptyState={
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No customers found"
              description="No registered customers match your search term."
            />
          }
          mobileCard={(c) => (
            <Card padding="sm" className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#20243A]">{c.fullName || 'Customer'}</p>
                  <p className="text-xs text-[#68708A]">{c.mobile}</p>
                </div>
                <span className="font-display text-sm font-extrabold text-[#6575E8] tabular-nums">
                  {formatCurrency(c.totalVerifiedSpent)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#ECEFF8] pt-2.5">
                <span className="text-xs text-[#68708A]">{c.totalOrders} orders</span>
                <Button
                  variant="sage"
                  size="sm"
                  disabled={detailLoading}
                  onClick={() => void openCustomerDetail(c.id)}
                >
                  View History
                </Button>
              </div>
            </Card>
          )}
        />
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName || 'Customer Details'}
        description={selected ? `#${selected.id} · ${selected.mobile}` : undefined}
        size="lg"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#F4F5FA] p-3.5">
                <p className="text-xs text-[#68708A]">Total Orders</p>
                <p className="font-display mt-0.5 text-xl font-extrabold text-[#20243A] tabular-nums">
                  {selected.totalOrders}
                </p>
              </div>
              <div className="rounded-xl bg-[#ECEEFE] p-3.5">
                <p className="text-xs text-[#5C67BD]">Verified Spent</p>
                <p className="font-display mt-0.5 text-xl font-extrabold text-[#6575E8] tabular-nums">
                  {formatCurrency(selected.totalVerifiedSpent)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4F5FA] p-3.5">
                <p className="text-xs text-[#68708A]">Email</p>
                <p className="mt-1 truncate text-sm font-semibold text-[#20243A]">
                  {selected.email || 'Not provided'}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#20243A]">Order History</h3>
              {selected.orders.length === 0 ? (
                <p className="mt-2 text-xs text-[#68708A]">No orders placed yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[#ECEFF8] rounded-xl border border-[#E6E9F4]">
                  {selected.orders.map((order) => (
                    <li
                      key={order.orderCode}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div>
                        <Link
                          to={`/operator/orders/${order.orderCode}`}
                          onClick={() => setSelected(null)}
                          className="font-display font-bold text-[#6575E8] hover:underline"
                        >
                          {order.orderCode}
                        </Link>
                        <p className="text-xs text-[#68708A]">{formatDateTime(order.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <OrderStatusBadge status={mapBackendOrderStatus(order.orderStatus)} />
                        <span className="font-display font-bold text-[#20243A] tabular-nums">
                          {formatCurrency(order.finalTotal)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
