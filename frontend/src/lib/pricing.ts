import type { PriceBreakdown, PrintPreferences, UploadedDocument } from '../types/index.ts'

export const BW_RATE_PER_SIDE = 3
export const COLOR_RATE_PER_SIDE = 10
export const MINIMUM_ORDER_AMOUNT = 10

export interface ParsedPageRange {
  count: number
  error: string | null
}

/**
 * Parses a custom page range like "1-3, 5, 8-10" against a maximum page count.
 * Returns the number of unique selected pages or a human-readable validation error.
 */
export function parsePageRange(rangeInput: string, maxPages: number): ParsedPageRange {
  const trimmed = rangeInput.trim()
  if (!trimmed) {
    return { count: 0, error: 'Enter a page range such as 1-3, 5.' }
  }
  if (maxPages <= 0) {
    return { count: 0, error: 'No pages available to select.' }
  }

  const selected = new Set<number>()
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean)

  for (const part of parts) {
    const singleMatch = /^(\d+)$/.exec(part)
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part)

    if (singleMatch) {
      const page = Number(singleMatch[1])
      if (page < 1 || page > maxPages) {
        return {
          count: 0,
          error: `Page ${page} is out of range (1–${maxPages}).`,
        }
      }
      selected.add(page)
    } else if (rangeMatch) {
      const start = Number(rangeMatch[1])
      const end = Number(rangeMatch[2])
      if (start < 1 || end < 1 || start > end) {
        return {
          count: 0,
          error: `Invalid range "${part}". Use ascending numbers like 1-4.`,
        }
      }
      if (end > maxPages) {
        return {
          count: 0,
          error: `Range "${part}" exceeds available pages (1–${maxPages}).`,
        }
      }
      for (let p = start; p <= end; p++) {
        selected.add(p)
      }
    } else {
      return {
        count: 0,
        error: `Invalid token "${part}". Use numbers, commas, and hyphens only.`,
      }
    }
  }

  return { count: selected.size, error: null }
}

/**
 * Calculates the order-level price breakdown.
 * One common set of printing preferences applies uniformly to every PDF in the order.
 *
 * Pricing rules:
 * - Black & White: ₹3 per printed side
 * - Colour: ₹10 per printed side
 * - Minimum order: ₹10
 * - Double-sided printing computes physical sheets as ceil(sidesPerDoc / 2) * copies per PDF
 *   so sheets are tracked separately from billable printed sides.
 */
export function calculatePriceSummary(
  documents: Pick<UploadedDocument, 'pageCount'>[],
  preferences: PrintPreferences
): PriceBreakdown {
  const safeCopies = Math.max(1, Math.floor(preferences.copies || 1))
  const ratePerSide = preferences.colorMode === 'color' ? COLOR_RATE_PER_SIDE : BW_RATE_PER_SIDE
  const documentCount = documents.length
  const totalSourcePages = documents.reduce((sum, doc) => sum + Math.max(0, doc.pageCount), 0)

  let selectedPagesTotal = 0
  let estimatedSheetsPerCopy = 0
  let rangeError: string | null = null

  if (documentCount > 0) {
    if (preferences.pageSelection === 'all') {
      selectedPagesTotal = totalSourcePages
      estimatedSheetsPerCopy = documents.reduce((sum, doc) => {
        const docPages = Math.max(0, doc.pageCount)
        return sum + (preferences.sides === 'double' ? Math.ceil(docPages / 2) : docPages)
      }, 0)
    } else {
      // Custom page range applies identically to every PDF in the order.
      // Validate against each document's page count; use the shortest doc as the strict upper bound if exceeded.
      for (const doc of documents) {
        const parsed = parsePageRange(preferences.customPageRange, doc.pageCount)
        if (parsed.error) {
          rangeError = parsed.error
          selectedPagesTotal = 0
          estimatedSheetsPerCopy = 0
          break
        }
        selectedPagesTotal += parsed.count
        estimatedSheetsPerCopy +=
          preferences.sides === 'double' ? Math.ceil(parsed.count / 2) : parsed.count
      }
    }
  }

  const printedSides = selectedPagesTotal * safeCopies
  const estimatedSheets = estimatedSheetsPerCopy * safeCopies
  const subtotal = printedSides * ratePerSide
  const meetsMinimum = documentCount > 0 && !rangeError && subtotal >= MINIMUM_ORDER_AMOUNT
  const minimumOrderAdjustment =
    documentCount > 0 && !rangeError && subtotal > 0 && subtotal < MINIMUM_ORDER_AMOUNT
      ? MINIMUM_ORDER_AMOUNT - subtotal
      : 0
  const finalTotal =
    documentCount > 0 && !rangeError && subtotal > 0
      ? Math.max(subtotal, MINIMUM_ORDER_AMOUNT)
      : 0

  return {
    documentCount,
    totalSourcePages,
    selectedPagesPerDocument:
      documentCount > 0 && preferences.pageSelection === 'custom' && !rangeError
        ? parsePageRange(preferences.customPageRange, documents[0].pageCount).count
        : 0,
    selectedPagesTotal,
    copies: safeCopies,
    colorMode: preferences.colorMode,
    sides: preferences.sides,
    ratePerSide,
    printedSides,
    estimatedSheets,
    subtotal,
    minimumOrderAmount: MINIMUM_ORDER_AMOUNT,
    minimumOrderAdjustment,
    meetsMinimum,
    finalTotal,
    rangeError,
  }
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

/**
 * Privacy guard: exact residential pickup address and gate instructions may only be
 * revealed to customers with a confirmed paid order that has not been cancelled/refunded.
 */
export function canRevealPickupDetails(
  paymentStatus: string,
  orderStatus: string
): boolean {
  return (
    paymentStatus === 'verified' &&
    orderStatus !== 'cancelled' &&
    orderStatus !== 'refund_pending' &&
    orderStatus !== 'awaiting_payment'
  )
}
