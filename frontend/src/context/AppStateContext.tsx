import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { INITIAL_OPERATOR_SETTINGS } from '../data/mockData'
import {
  customerAuthApi,
  ensureCsrfToken,
  operatorAuthApi,
  publicApi,
  type CustomerProfileDto,
  type OperatorProfileDto,
  type PublicBusinessInfoDto,
} from '../lib/api'
import { calculatePriceSummary } from '../lib/pricing'
import type {
  Customer,
  OperatorSettings,
  PriceBreakdown,
  PrintPreferences,
  ToastMessage,
  UploadedDocument,
} from '../types'

interface AppStateValue {
  // Public info from GET /api/public/info
  publicInfo: PublicBusinessInfoDto | null
  refreshPublicInfo: () => Promise<void>

  // Real session-backed customer auth
  authChecked: boolean
  customer: Customer | null
  pendingMobile: string | null
  setPendingMobile: (mobile: string | null) => void
  setCustomerFromProfile: (profile: CustomerProfileDto) => void
  refreshCustomer: () => Promise<Customer | null>
  updateCustomerProfile: (name: string, email?: string) => Promise<CustomerProfileDto>
  logoutCustomer: () => Promise<void>

  // Real session-backed operator auth
  operator: OperatorProfileDto | null
  operatorAuthenticated: boolean
  setOperator: (profile: OperatorProfileDto | null) => void
  refreshOperator: () => Promise<OperatorProfileDto | null>
  logoutOperator: () => Promise<void>

  // Draft order (real File objects + common order-level preferences)
  draftDocuments: UploadedDocument[]
  setDraftDocuments: React.Dispatch<React.SetStateAction<UploadedDocument[]>>
  preferences: PrintPreferences
  setPreferences: React.Dispatch<React.SetStateAction<PrintPreferences>>
  priceSummary: PriceBreakdown
  resetDraftOrder: () => void

  // Settings (public info synced into display fields)
  settings: OperatorSettings
  updateSettings: (partial: Partial<OperatorSettings>) => void

  // Toast notifications
  toasts: ToastMessage[]
  showToast: (toast: Omit<ToastMessage, 'id'>) => void
  dismissToast: (id: string) => void
}

const DEFAULT_PREFERENCES: PrintPreferences = {
  colorMode: 'bw',
  pageSelection: 'all',
  customPageRange: '',
  copies: 1,
  sides: 'single',
}

function mapProfileToCustomer(p: CustomerProfileDto): Customer {
  return {
    id: String(p.id),
    name: p.fullName || 'Customer',
    mobile: p.mobile,
    email: p.email ?? undefined,
    joinedAt: '',
    totalOrders: 0,
    totalSpent: 0,
    lastOrderAt: '',
  }
}

const AppStateContext = createContext<AppStateValue | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [authChecked, setAuthChecked] = useState(false)
  const [publicInfo, setPublicInfo] = useState<PublicBusinessInfoDto | null>(null)
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [pendingMobile, setPendingMobile] = useState<string | null>(null)
  const [operator, setOperator] = useState<OperatorProfileDto | null>(null)

  const [draftDocuments, setDraftDocuments] = useState<UploadedDocument[]>([])
  const [preferences, setPreferences] = useState<PrintPreferences>(DEFAULT_PREFERENCES)
  const [settings, setSettings] = useState<OperatorSettings>(INITIAL_OPERATOR_SETTINGS)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const refreshPublicInfo = useCallback(async () => {
    try {
      const info = await publicApi.getInfo()
      setPublicInfo(info)
      setSettings((prev) => ({
        ...prev,
        businessName: info.businessName,
        publicPickupArea: info.publicPickupArea,
        businessHours: info.businessHours,
        acceptingOrders: info.acceptingOrders,
      }))
    } catch {
      // Keep default public fallback text if backend is offline
    }
  }, [])

  const setCustomerFromProfile = useCallback((profile: CustomerProfileDto) => {
    setCustomer(mapProfileToCustomer(profile))
  }, [])

  const refreshCustomer = useCallback(async (): Promise<Customer | null> => {
    try {
      const profile = await customerAuthApi.getMe()
      const mapped = mapProfileToCustomer(profile)
      setCustomer(mapped)
      return mapped
    } catch {
      setCustomer(null)
      return null
    }
  }, [])

  const refreshOperator = useCallback(async (): Promise<OperatorProfileDto | null> => {
    try {
      const profile = await operatorAuthApi.getMe()
      setOperator(profile)
      setSettings((prev) => ({
        ...prev,
        operatorName: profile.fullName,
        operatorMobile: profile.mobile,
      }))
      return profile
    } catch {
      setOperator(null)
      return null
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      await ensureCsrfToken().catch(() => undefined)
      await Promise.allSettled([refreshPublicInfo(), refreshCustomer(), refreshOperator()])
      if (active) setAuthChecked(true)
    })()
    return () => {
      active = false
    }
  }, [refreshPublicInfo, refreshCustomer, refreshOperator])

  const priceSummary = useMemo(
    () =>
      calculatePriceSummary(
        draftDocuments.filter((d) => d.status !== 'error'),
        preferences
      ),
    [draftDocuments, preferences]
  )

  const showToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev, { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 4200)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const updateCustomerProfile = useCallback(async (name: string, email?: string) => {
    const updated = await customerAuthApi.updateMe(name, email)
    setCustomer(mapProfileToCustomer(updated))
    return updated
  }, [])

  const logoutCustomer = useCallback(async () => {
    await customerAuthApi.logout().catch(() => undefined)
    setCustomer(null)
    setPendingMobile(null)
    setDraftDocuments([])
  }, [])

  const logoutOperator = useCallback(async () => {
    await operatorAuthApi.logout().catch(() => undefined)
    setOperator(null)
  }, [])

  const resetDraftOrder = useCallback(() => {
    setDraftDocuments([])
    setPreferences(DEFAULT_PREFERENCES)
  }, [])

  const updateSettings = useCallback((partial: Partial<OperatorSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }))
  }, [])

  const value: AppStateValue = {
    publicInfo,
    refreshPublicInfo,
    authChecked,
    customer,
    pendingMobile,
    setPendingMobile,
    setCustomerFromProfile,
    refreshCustomer,
    updateCustomerProfile,
    logoutCustomer,
    operator,
    operatorAuthenticated: Boolean(operator),
    setOperator,
    refreshOperator,
    logoutOperator,
    draftDocuments,
    setDraftDocuments,
    preferences,
    setPreferences,
    priceSummary,
    resetDraftOrder,
    settings,
    updateSettings,
    toasts,
    showToast,
    dismissToast,
  }

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext)
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider')
  }
  return ctx
}
