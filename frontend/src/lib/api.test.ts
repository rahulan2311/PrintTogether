import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  ApiError,
  mapBackendOrderStatus,
  mapBackendPaymentStatus,
  readCookieFromString,
  toBackendColorMode,
  toBackendPageSelection,
  toBackendPrintSides,
} from './api.ts'

describe('api client helpers', () => {
  it('extracts XSRF-TOKEN cookie safely from cookie header string', () => {
    const header = 'PT_SESSION=abc123; XSRF-TOKEN=tok%2D987; other=val'
    assert.equal(readCookieFromString(header, 'XSRF-TOKEN'), 'tok-987')
    assert.equal(readCookieFromString(header, 'MISSING'), null)
  })

  it('maps backend enums to frontend status tokens cleanly', () => {
    assert.equal(mapBackendOrderStatus('READY_FOR_PICKUP'), 'ready_for_pickup')
    assert.equal(mapBackendOrderStatus('REFUND_PENDING'), 'refund_pending')
    assert.equal(mapBackendPaymentStatus('VERIFIED'), 'verified')
    assert.equal(toBackendColorMode('color'), 'COLOR')
    assert.equal(toBackendColorMode('bw'), 'BW')
    assert.equal(toBackendPageSelection('custom'), 'CUSTOM')
    assert.equal(toBackendPrintSides('double'), 'DOUBLE')
  })

  it('preserves status and fieldErrors on ApiError', () => {
    const err = new ApiError(400, 'Validation failed', { mobile: 'Invalid mobile' })
    assert.equal(err.status, 400)
    assert.equal(err.message, 'Validation failed')
    assert.equal(err.fieldErrors?.mobile, 'Invalid mobile')
  })
})
