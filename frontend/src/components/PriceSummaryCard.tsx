import { AlertCircle, Info, Receipt } from 'lucide-react'
import { Card } from './ui/Card'
import { formatCurrency } from '../lib/pricing'
import type { PriceBreakdown } from '../types'

interface PriceSummaryCardProps {
  summary: PriceBreakdown
  title?: string
}

export function PriceSummaryCard({ summary, title = 'Price Summary' }: PriceSummaryCardProps) {
  const modeLabel = summary.colorMode === 'color' ? 'Colour (₹10/side)' : 'Black & White (₹3/side)'
  const sidesLabel = summary.sides === 'double' ? 'Double-sided' : 'Single-sided'

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-white/80 bg-white/55 px-5 py-4">
        <div className="flex items-center gap-2">
          <Receipt className="h-4.5 w-4.5 text-[#6575E8]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#20243A]">{title}</h2>
        </div>
        <span className="rounded-full border border-[#D2D8FA] bg-[#ECEEFE] px-2.5 py-0.5 text-[11px] font-semibold text-[#4452C9]">
          Estimate
        </span>
      </div>

      <div className="space-y-4 p-5">
        <dl className="space-y-2.5 text-[15px]">
          <div className="flex justify-between gap-2">
            <dt className="text-[#68708A]">PDFs in order</dt>
            <dd className="font-semibold text-[#20243A] tabular-nums">{summary.documentCount}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#68708A]">Total source pages</dt>
            <dd className="font-semibold text-[#20243A] tabular-nums">{summary.totalSourcePages}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#68708A]">Copies</dt>
            <dd className="font-semibold text-[#20243A] tabular-nums">{summary.copies}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#68708A]">Printing mode</dt>
            <dd className="font-semibold text-[#20243A]">{modeLabel}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#68708A]">Layout</dt>
            <dd className="font-semibold text-[#20243A]">{sidesLabel}</dd>
          </div>

          <div className="my-2 space-y-2.5 border-t border-dashed border-[#DCE0EE] pt-3">
            <div className="flex justify-between gap-2">
              <dt className="text-[#68708A]">Printed sides (chargeable)</dt>
              <dd className="font-bold text-[#20243A] tabular-nums">{summary.printedSides}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#68708A]">Estimated paper sheets</dt>
              <dd className="font-semibold text-[#20243A] tabular-nums">{summary.estimatedSheets}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#68708A]">Subtotal</dt>
              <dd className="font-semibold text-[#20243A] tabular-nums">{formatCurrency(summary.subtotal)}</dd>
            </div>
            {summary.minimumOrderAdjustment > 0 && (
              <div className="flex justify-between gap-2 text-[#8E5D0D]">
                <dt>Minimum order adjustment</dt>
                <dd className="font-semibold tabular-nums">+{formatCurrency(summary.minimumOrderAdjustment)}</dd>
              </div>
            )}
          </div>
        </dl>

        <div className="flex items-baseline justify-between rounded-2xl bg-gradient-to-r from-[#ECEEFE] to-[#F2EFFD] px-4 py-4">
          <span className="text-sm font-bold text-[#20243A]">Final Total</span>
          <span className="font-display text-2xl font-extrabold text-[#4452C9] tabular-nums">
            {formatCurrency(summary.finalTotal)}
          </span>
        </div>

        {summary.rangeError ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#F5C6CE] bg-[#FCECEF] p-3 text-xs text-[#A62C37]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{summary.rangeError}</span>
          </div>
        ) : summary.documentCount > 0 && !summary.meetsMinimum ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#F2DCB0] bg-[#FDF4E3] p-3 text-xs text-[#8E5D0D]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Minimum order is {formatCurrency(summary.minimumOrderAmount)}. A{' '}
              {formatCurrency(summary.minimumOrderAdjustment)} adjustment applies.
            </span>
          </div>
        ) : null}

        <div className="flex items-start gap-2 rounded-xl bg-white/65 p-3 text-xs leading-relaxed text-[#68708A]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6575E8]" aria-hidden="true" />
          <span>
            Billing is based strictly on chargeable printed sides (B&amp;W ₹3, Colour ₹10). Double-sided printing reduces paper sheets, not chargeable printed sides. Exact page counts are verified by the server on upload.
          </span>
        </div>
      </div>
    </Card>
  )
}
