import { useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { LoadingState } from '../../components/ui/LoadingState'
import { ApiError, operatorApi, type OperatorReportsResponseDto } from '../../lib/api'
import { formatCurrency } from '../../lib/pricing'

export function OperatorReportsPage() {
  const [report, setReport] = useState<OperatorReportsResponseDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    operatorApi
      .getReports()
      .then((data) => {
        if (!cancelled) setReport(data)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load reports.')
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
    return <LoadingState label="Loading revenue reports..." />
  }

  const totalMix = (report?.bwOrders ?? 0) + (report?.colorOrders ?? 0)
  const bwShare = totalMix > 0 ? Math.round(((report?.bwOrders ?? 0) / totalMix) * 100) : 0
  const colorShare = totalMix > 0 ? 100 - bwShare : 0

  const periodSeries = [
    { label: 'Today', value: report?.dailyVerifiedRevenue ?? 0, accent: 'bg-[#A9A0F5]' },
    { label: 'Last 7 Days', value: report?.weeklyVerifiedRevenue ?? 0, accent: 'bg-[#6575E8]' },
    { label: 'Last 30 Days', value: report?.monthlyVerifiedRevenue ?? 0, accent: 'bg-[#4452C9]' },
  ]
  const maxPeriod = Math.max(...periodSeries.map((p) => p.value), 1)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[#6575E8] uppercase">Analytics</p>
        <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#20243A]">
          Reports
        </h1>
        <p className="mt-1 text-sm text-[#68708A]">
          Verified revenue and order mix calculated live from MySQL (Asia/Kolkata boundaries).
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Daily Verified Revenue', value: formatCurrency(report?.dailyVerifiedRevenue ?? 0), highlight: false },
          { label: 'Weekly Verified Revenue', value: formatCurrency(report?.weeklyVerifiedRevenue ?? 0), highlight: false },
          { label: 'Monthly Verified Revenue', value: formatCurrency(report?.monthlyVerifiedRevenue ?? 0), highlight: true },
          { label: 'Avg Order Value', value: formatCurrency(report?.averageOrderValue ?? 0), highlight: false },
        ].map((metric) => (
          <Card
            key={metric.label}
            padding="md"
            className={metric.highlight ? 'border-[#C9CEF8] bg-[#ECEEFE]' : ''}
          >
            <p className="text-xs font-semibold text-[#68708A]">{metric.label}</p>
            <p
              className={`font-display mt-2 text-3xl font-extrabold tabular-nums ${
                metric.highlight ? 'text-[#6575E8]' : 'text-[#20243A]'
              }`}
            >
              {metric.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card padding="lg" className="lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#20243A]">Verified Revenue Comparison</h2>
            <span className="text-xs font-semibold text-[#68708A]">
              {report?.paidOrders ?? 0} paid / {report?.totalOrders ?? 0} total orders
            </span>
          </div>

          <div className="mt-7 flex h-56 items-end gap-6 sm:gap-10">
            {periodSeries.map((point) => {
              const heightPct =
                point.value > 0 ? Math.max(10, Math.round((point.value / maxPeriod) * 100)) : 4
              return (
                <div key={point.label} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-bold text-[#20243A] tabular-nums">
                    {formatCurrency(point.value)}
                  </span>
                  <div className="flex h-40 w-full items-end rounded-xl bg-[#F0F2FA] p-1.5">
                    <div
                      className={`w-full rounded-lg transition-all ${point.accent}`}
                      style={{ height: `${heightPct}%` }}
                      title={`${point.label}: ${formatCurrency(point.value)}`}
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#68708A]">{point.label}</span>
                </div>
              )
            })}
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col justify-between lg:col-span-5">
          <div>
            <h2 className="text-base font-bold text-[#20243A]">B&amp;W vs Colour Orders</h2>
            <p className="mt-1 text-xs text-[#68708A]">Paid order breakdown</p>

            <div className="mt-6 flex h-4 w-full overflow-hidden rounded-full bg-[#ECEFF8]">
              <div className="bg-[#20243A]" style={{ width: `${bwShare}%` }} />
              <div className="bg-[#6575E8]" style={{ width: `${colorShare}%` }} />
            </div>

            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-[#F4F5FA] px-4 py-3">
                <span className="inline-flex items-center gap-2 font-medium text-[#4F5670]">
                  <span className="h-3 w-3 rounded-full bg-[#20243A]" />
                  Black &amp; White
                </span>
                <span className="font-display font-bold text-[#20243A] tabular-nums">
                  {report?.bwOrders ?? 0} ({bwShare}%)
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#ECEEFE] px-4 py-3">
                <span className="inline-flex items-center gap-2 font-medium text-[#6575E8]">
                  <span className="h-3 w-3 rounded-full bg-[#6575E8]" />
                  Colour
                </span>
                <span className="font-display font-bold text-[#6575E8] tabular-nums">
                  {report?.colorOrders ?? 0} ({colorShare}%)
                </span>
              </div>
            </div>
          </div>

          <p className="mt-6 rounded-xl border border-[#E6E9F4] bg-[#F4F5FA] p-3 text-xs text-[#68708A]">
            Only orders with verified payment status are included in revenue totals.
          </p>
        </Card>
      </div>
    </div>
  )
}
