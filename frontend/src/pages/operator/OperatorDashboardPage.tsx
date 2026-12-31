import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  ClipboardList,
  Clock,
  IndianRupee,
  PackageCheck,
  Printer,
  Users,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { LoadingState } from '../../components/ui/LoadingState'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge'
import {
  ApiError,
  mapBackendOrderStatus,
  mapBackendPaymentStatus,
  operatorApi,
  type OperatorDashboardResponseDto,
  type OperatorOrderDetailResponseDto,
} from '../../lib/api'
import { formatCurrency, formatDateTime } from '../../lib/pricing'

export function OperatorDashboardPage() {
  const [dashboard, setDashboard] = useState<OperatorDashboardResponseDto | null>(null)
  const [recentOrders, setRecentOrders] = useState<OperatorOrderDetailResponseDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([operatorApi.getDashboard(), operatorApi.listOrders({ size: 5 })])
      .then(([dash, ordersPage]) => {
        if (!cancelled) {
          setDashboard(dash)
          setRecentOrders(ordersPage.content)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load dashboard data.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return <LoadingState label="Loading operator overview..." />
  }

  const kpis = [
    {
      label: "Today's Orders",
      value: dashboard?.todaysOrders ?? 0,
      icon: ClipboardList,
      tone: 'bg-[#ECEEFE] text-[#6575E8]',
    },
    {
      label: 'Awaiting Processing',
      value: dashboard?.awaitingProcessing ?? 0,
      icon: Clock,
      tone: 'bg-[#FDF4E3] text-[#8E5D0D]',
    },
    {
      label: 'Processing',
      value: dashboard?.processing ?? 0,
      icon: Printer,
      tone: 'bg-[#F0F1FA] text-[#35407A]',
    },
    {
      label: 'Ready for Pickup',
      value: dashboard?.readyForPickup ?? 0,
      icon: PackageCheck,
      tone: 'bg-[#ECEEFE] text-[#2A358A]',
    },
    {
      label: "Today's Verified Revenue",
      value: formatCurrency(dashboard?.todaysVerifiedRevenue ?? 0),
      icon: IndianRupee,
      tone: 'bg-[#ECEEFE] text-[#6575E8]',
    },
    {
      label: 'Total Customers',
      value: dashboard?.totalCustomers ?? 0,
      icon: Users,
      tone: 'bg-[#F0F2FA] text-[#4F5670]',
    },
  ]

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[#6575E8] uppercase">Overview</p>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#20243A]">
            Today&apos;s Print Desk
          </h1>
          <p className="mt-1 text-sm text-[#68708A]">
            Live snapshot of incoming paid orders, print queue, and verified revenue.
          </p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-2.5">
          <Link to="/operator/queue">
            <Button variant="outline" size="sm" fullWidth>Process Timeline</Button>
          </Link>
          <Link to="/operator/payments">
            <Button variant="outline" size="sm" fullWidth>Payments &amp; History</Button>
          </Link>
          <Link to="/operator/orders" className="col-span-2 sm:col-span-1">
            <Button size="sm" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
              Manage All Orders
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <Card key={kpi.label} padding="sm" interactive className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center sm:p-5">
              <div>
                <p className="text-[11px] font-semibold text-[#68708A] sm:text-xs">{kpi.label}</p>
                <p className="font-display mt-1 text-2xl font-extrabold text-[#20243A] tabular-nums sm:mt-2 sm:text-3xl">
                  {kpi.value}
                </p>
              </div>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 sm:rounded-2xl ${kpi.tone}`}>
                <Icon className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5" aria-hidden="true" />
              </div>
            </Card>
          )
        })}
      </div>

      {/* Recent Print Queue */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E6E9F4] bg-[#F4F5FA] px-5 py-4">
          <h2 className="text-base font-bold text-[#20243A]">Recent Print Queue</h2>
          <Link to="/operator/orders" className="text-xs font-semibold text-[#6575E8] hover:underline">
            View all orders &rarr;
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#68708A]">
            No paid orders in the printing queue yet.
          </div>
        ) : (
          <div className="divide-y divide-[#ECEFF8]">
            {recentOrders.map((order) => (
              <div
                key={order.orderCode}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#F4F5FA]/70 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#20243A]">
                      {order.orderCode}
                    </span>
                    <OrderStatusBadge status={mapBackendOrderStatus(order.orderStatus)} />
                    <PaymentStatusBadge status={mapBackendPaymentStatus(order.paymentStatus)} />
                  </div>
                  <p className="mt-1 text-xs text-[#68708A]">
                    <strong className="text-[#4F5670]">
                      {order.customerName || 'Customer'}
                    </strong>{' '}
                    · {order.documentCount} PDF ·{' '}
                    {order.colorMode === 'COLOR' ? 'Colour' : 'B&W'} ·{' '}
                    {order.printSides === 'DOUBLE' ? 'Double-sided' : 'Single-sided'} ·{' '}
                    {formatDateTime(order.createdAt)}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="font-display text-base font-extrabold text-[#20243A] tabular-nums">
                    {formatCurrency(order.finalTotal)}
                  </span>
                  <Link to={`/operator/orders/${order.orderCode}`}>
                    <Button variant="sage" size="sm">
                      Open Workspace
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
