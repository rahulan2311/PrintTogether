import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowRight, FileText, HelpCircle, Upload, User } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import { StatusTimeline } from '../../components/ui/StatusTimeline'
import { useAppState } from '../../context/AppStateContext'
import {
  ApiError,
  mapBackendOrderStatus,
  mapBackendPaymentStatus,
  ordersApi,
  type OrderSummaryResponseDto,
} from '../../lib/api'
import { formatCurrency, formatDateTime } from '../../lib/pricing'

type Tab = 'active' | 'completed' | 'cancelled' | 'payments'

export function DashboardPage() {
  const { customer, authChecked } = useAppState()
  const [orders, setOrders] = useState<OrderSummaryResponseDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('active')

  useEffect(() => {
    if (!authChecked) return
    if (!customer) {
      setOrders([])
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    ordersApi
      .list()
      .then((data) => {
        if (!cancelled) setOrders(data)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load your orders.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [authChecked, customer])

  const activeOrders = useMemo(
    () =>
      orders.filter((o) =>
        ['AWAITING_PAYMENT', 'PAID', 'PROCESSING', 'READY_FOR_PICKUP'].includes(o.orderStatus)
      ),
    [orders]
  )
  const completedOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'COLLECTED'),
    [orders]
  )
  const cancelledOrders = useMemo(
    () => orders.filter((o) => ['CANCELLED', 'REFUND_PENDING'].includes(o.orderStatus)),
    [orders]
  )

  const featuredOrder = activeOrders[0]
  const displayedOrders =
    activeTab === 'active'
      ? activeOrders
      : activeTab === 'completed'
      ? completedOrders
      : cancelledOrders

  if (!authChecked || loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <LoadingState label="Loading your orders..." />
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<User className="h-6 w-6" />}
          title="Sign in to view your dashboard"
          description="Verify your mobile number with OTP to track your orders and payment history."
          action={
            <Link to="/login">
              <Button>Login with Mobile OTP</Button>
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Welcome header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[#6575E8] uppercase">
            Customer Dashboard
          </p>
          <h1 className="font-display mt-1.5 text-3xl font-extrabold tracking-tight text-[#20243A]">
            Welcome back{customer.name ? `, ${customer.name}` : ''}
          </h1>
          <p className="mt-1 text-sm text-[#68708A]">
            Track your active prints, review payment history, and place new orders quickly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/profile">
            <Button variant="outline" size="sm" leftIcon={<User className="h-4 w-4" />}>
              Profile
            </Button>
          </Link>
          <Link to="/support">
            <Button variant="outline" size="sm" leftIcon={<HelpCircle className="h-4 w-4" />}>
              Support
            </Button>
          </Link>
          <Link to="/upload">
            <Button size="sm" leftIcon={<Upload className="h-4 w-4" />}>
              Upload &amp; Print
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Prominent active order card */}
      {featuredOrder && (
        <Card padding="lg" className="mt-7 border-[#C9CEF8] bg-white">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold tracking-wider text-[#6575E8] uppercase">
                  Active Order
                </span>
                <OrderStatusBadge status={mapBackendOrderStatus(featuredOrder.orderStatus)} />
                <PaymentStatusBadge status={mapBackendPaymentStatus(featuredOrder.paymentStatus)} />
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold text-[#20243A]">
                {featuredOrder.orderCode}
              </h2>
              <p className="mt-1 text-xs text-[#68708A]">
                {featuredOrder.documentCount} PDF{featuredOrder.documentCount === 1 ? '' : 's'} ·{' '}
                {featuredOrder.colorMode === 'COLOR' ? 'Colour' : 'Black & White'} ·{' '}
                {featuredOrder.printSides === 'DOUBLE' ? 'Double-sided' : 'Single-sided'} ·{' '}
                {formatCurrency(featuredOrder.finalTotal)}
              </p>
            </div>
            <Link to={`/orders/${featuredOrder.orderCode}`}>
              <Button variant="sage" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Track Order
              </Button>
            </Link>
          </div>
          <div className="mt-6">
            <StatusTimeline status={mapBackendOrderStatus(featuredOrder.orderStatus)} compact />
          </div>
        </Card>
      )}

      {/* KPI row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card padding="md">
          <p className="text-xs font-semibold text-[#68708A]">Active Orders</p>
          <p className="font-display mt-1.5 text-3xl font-extrabold text-[#6575E8] tabular-nums">
            {activeOrders.length}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs font-semibold text-[#68708A]">Completed Orders</p>
          <p className="font-display mt-1.5 text-3xl font-extrabold text-[#20243A] tabular-nums">
            {completedOrders.length}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs font-semibold text-[#68708A]">Cancelled / Refund Pending</p>
          <p className="font-display mt-1.5 text-3xl font-extrabold text-[#68708A] tabular-nums">
            {cancelledOrders.length}
          </p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="mt-9 flex gap-1.5 overflow-x-auto border-b border-[#E6E9F4] pb-px">
        {[
          { id: 'active' as const, label: `Active (${activeOrders.length})` },
          { id: 'completed' as const, label: `Completed (${completedOrders.length})` },
          { id: 'cancelled' as const, label: `Cancelled (${cancelledOrders.length})` },
          { id: 'payments' as const, label: 'Payment Summary' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'border-[#6575E8] text-[#6575E8]'
                : 'border-transparent text-[#68708A] hover:text-[#20243A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="mt-6">
        {activeTab === 'payments' ? (
          orders.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No payment records yet"
              description="Once you place an order, payment statuses will appear here."
            />
          ) : (
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E6E9F4] text-left text-sm">
                  <thead className="bg-[#F4F5FA]">
                    <tr>
                      <th className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-[#68708A] uppercase">
                        Order
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-[#68708A] uppercase">
                        Date
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-[#68708A] uppercase">
                        Sides / Sheets
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-[#68708A] uppercase">
                        Status
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-[#68708A] uppercase text-right">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFF8]">
                    {orders.map((order) => (
                      <tr key={order.orderCode} className="hover:bg-[#F4F5FA]/70">
                        <td className="px-5 py-4 font-bold text-[#6575E8]">
                          <Link to={`/orders/${order.orderCode}`} className="hover:underline">
                            {order.orderCode}
                          </Link>
                        </td>
                        <td className="px-5 py-4 text-[#68708A] whitespace-nowrap">
                          {formatDateTime(order.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-[#4F5670] tabular-nums">
                          {order.printedSides} / {order.estimatedSheets}
                        </td>
                        <td className="px-5 py-4">
                          <PaymentStatusBadge
                            status={mapBackendPaymentStatus(order.paymentStatus)}
                          />
                        </td>
                        <td className="px-5 py-4 text-right font-bold text-[#20243A] tabular-nums">
                          {formatCurrency(order.finalTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )
        ) : displayedOrders.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No orders here yet"
            description="When you place a print order in this category, it will show up right here."
            action={
              <Link to="/upload">
                <Button size="sm">Upload &amp; Print</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-3.5">
            {displayedOrders.map((order) => (
              <Card key={order.orderCode} padding="md" interactive>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-base font-bold text-[#20243A]">
                        {order.orderCode}
                      </span>
                      <OrderStatusBadge status={mapBackendOrderStatus(order.orderStatus)} />
                    </div>
                    <p className="text-xs text-[#68708A]">
                      {formatDateTime(order.createdAt)} · {order.documentCount} PDF
                      {order.documentCount === 1 ? '' : 's'} ·{' '}
                      {order.colorMode === 'COLOR' ? 'Colour' : 'B&W'} ·{' '}
                      {order.printSides === 'DOUBLE' ? 'Double-sided' : 'Single-sided'} ·{' '}
                      {order.copies} cop{order.copies === 1 ? 'y' : 'ies'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="font-display text-lg font-extrabold text-[#20243A] tabular-nums">
                        {formatCurrency(order.finalTotal)}
                      </p>
                      <PaymentStatusBadge status={mapBackendPaymentStatus(order.paymentStatus)} />
                    </div>
                    <Link to={`/orders/${order.orderCode}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        Details
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
