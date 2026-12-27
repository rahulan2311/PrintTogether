import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  BW_RATE_PER_SIDE,
  COLOR_RATE_PER_SIDE,
  MINIMUM_ORDER_AMOUNT,
  calculatePriceSummary,
  canRevealPickupDetails,
  parsePageRange,
} from './pricing.ts'

describe('parsePageRange', () => {
  it('parses single pages and ranges and deduplicates overlaps', () => {
    const result = parsePageRange('1-3, 2, 5, 7-8', 10)
    assert.equal(result.error, null)
    assert.equal(result.count, 6)
  })

  it('rejects out-of-range pages', () => {
    const result = parsePageRange('1-12', 10)
    assert.equal(result.count, 0)
    assert.ok(result.error?.includes('exceeds'))
  })

  it('rejects reversed or malformed tokens', () => {
    assert.ok(parsePageRange('5-2', 10).error)
    assert.ok(parsePageRange('abc', 10).error)
    assert.ok(parsePageRange('   ', 10).error)
  })
})

describe('calculatePriceSummary', () => {
  it('computes single-sided B&W across multiple PDFs', () => {
    const summary = calculatePriceSummary(
      [{ pageCount: 4 }, { pageCount: 6 }],
      {
        colorMode: 'bw',
        pageSelection: 'all',
        customPageRange: '',
        copies: 2,
        sides: 'single',
      }
    )
    assert.equal(summary.documentCount, 2)
    assert.equal(summary.totalSourcePages, 10)
    assert.equal(summary.printedSides, 20)
    assert.equal(summary.estimatedSheets, 20)
    assert.equal(summary.ratePerSide, BW_RATE_PER_SIDE)
    assert.equal(summary.subtotal, 60)
    assert.equal(summary.finalTotal, 60)
    assert.equal(summary.meetsMinimum, true)
  })

  it('calculates double-sided sheets separately from billable printed sides', () => {
    const summary = calculatePriceSummary(
      [{ pageCount: 5 }, { pageCount: 4 }],
      {
        colorMode: 'color',
        pageSelection: 'all',
        customPageRange: '',
        copies: 2,
        sides: 'double',
      }
    )
    // Sides: (5 + 4) * 2 = 18 billable sides
    // Sheets per copy: ceil(5/2) + ceil(4/2) = 3 + 2 = 5 -> 5 * 2 = 10 sheets
    assert.equal(summary.printedSides, 18)
    assert.equal(summary.estimatedSheets, 10)
    assert.equal(summary.ratePerSide, COLOR_RATE_PER_SIDE)
    assert.equal(summary.subtotal, 180)
    assert.equal(summary.finalTotal, 180)
  })

  it('enforces the ₹10 minimum order threshold', () => {
    const summary = calculatePriceSummary(
      [{ pageCount: 2 }],
      {
        colorMode: 'bw',
        pageSelection: 'all',
        customPageRange: '',
        copies: 1,
        sides: 'single',
      }
    )
    assert.equal(summary.subtotal, 6)
    assert.equal(summary.meetsMinimum, false)
    assert.equal(summary.minimumOrderAdjustment, 4)
    assert.equal(summary.finalTotal, MINIMUM_ORDER_AMOUNT)
  })

  it('applies custom page ranges uniformly to all PDFs', () => {
    const summary = calculatePriceSummary(
      [{ pageCount: 8 }, { pageCount: 10 }],
      {
        colorMode: 'bw',
        pageSelection: 'custom',
        customPageRange: '1-3, 5',
        copies: 1,
        sides: 'double',
      }
    )
    assert.equal(summary.rangeError, null)
    assert.equal(summary.selectedPagesTotal, 8)
    assert.equal(summary.printedSides, 8)
    assert.equal(summary.estimatedSheets, 4)
    assert.equal(summary.subtotal, 24)
  })

  it('flags invalid custom range if it exceeds the shortest PDF', () => {
    const summary = calculatePriceSummary(
      [{ pageCount: 3 }, { pageCount: 10 }],
      {
        colorMode: 'bw',
        pageSelection: 'custom',
        customPageRange: '1-5',
        copies: 1,
        sides: 'single',
      }
    )
    assert.ok(summary.rangeError)
    assert.equal(summary.finalTotal, 0)
    assert.equal(summary.meetsMinimum, false)
  })
})

describe('canRevealPickupDetails', () => {
  it('allows pickup address only for verified non-cancelled orders', () => {
    assert.equal(canRevealPickupDetails('verified', 'paid'), true)
    assert.equal(canRevealPickupDetails('verified', 'processing'), true)
    assert.equal(canRevealPickupDetails('verified', 'ready_for_pickup'), true)
    assert.equal(canRevealPickupDetails('verified', 'collected'), true)
  })

  it('blocks pickup address for unpaid, failed, cancelled, or refund-pending orders', () => {
    assert.equal(canRevealPickupDetails('pending', 'awaiting_payment'), false)
    assert.equal(canRevealPickupDetails('failed', 'awaiting_payment'), false)
    assert.equal(canRevealPickupDetails('verified', 'cancelled'), false)
    assert.equal(canRevealPickupDetails('refund_pending', 'refund_pending'), false)
    assert.equal(canRevealPickupDetails('refunded', 'cancelled'), false)
  })
})
