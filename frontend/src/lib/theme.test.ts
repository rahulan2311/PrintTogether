import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isValidThemeMode, nextThemeMode, resolveTheme } from './theme.ts'

describe('theme helpers', () => {
  it('validates supported theme modes only', () => {
    assert.equal(isValidThemeMode('light'), true)
    assert.equal(isValidThemeMode('dark'), true)
    assert.equal(isValidThemeMode('system'), true)
    assert.equal(isValidThemeMode('neon'), false)
    assert.equal(isValidThemeMode(null), false)
  })

  it('resolves explicit and system theme preferences', () => {
    assert.equal(resolveTheme('light', true), 'light')
    assert.equal(resolveTheme('dark', false), 'dark')
    assert.equal(resolveTheme('system', true), 'dark')
    assert.equal(resolveTheme('system', false), 'light')
  })

  it('cycles light -> dark -> system -> light', () => {
    assert.equal(nextThemeMode('light'), 'dark')
    assert.equal(nextThemeMode('dark'), 'system')
    assert.equal(nextThemeMode('system'), 'light')
  })
})
