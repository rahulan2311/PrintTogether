/**
 * Central typed API client for PrintTogether V1.
 * - Uses server-side HttpOnly PT_SESSION cookies via credentials: 'include'
 * - Never stores authentication tokens in localStorage or sessionStorage
 * - Automatically retrieves XSRF-TOKEN from /api/csrf and sends X-XSRF-TOKEN on mutations
 */

export type BackendColorMode = 'BW' | 'COLOR'
export type BackendPageSelection = 'ALL' | 'CUSTOM'
export type BackendPrintSides = 'SINGLE' | 'DOUBLE'
export type BackendOrderStatus =
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'READY_FOR_PICKUP'
  | 'COLLECTED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
export type BackendPaymentStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'FAILED'
  | 'REFUND_PENDING'
  | 'REFUNDED'

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors?: Record<string, string>

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export interface PublicBusinessInfoDto {
  businessName: string
  publicPickupArea: string
  businessHours: string
  bwRatePerSide: number
  colorRatePerSide: number
  minimumOrderAmount: number
  acceptingOrders: boolean
}

export interface OtpRequestResponseDto {
  mobile: string
  expiresInSeconds: number
  resendAfterSeconds: number
  message: string
}

export interface CustomerProfileDto {
  id: number
  role: 'CUSTOMER' | 'OPERATOR'
  fullName: string | null
  mobile: string
  email: string | null
  profileComplete: boolean
}

export interface OperatorProfileDto {
  id: number
  role: 'CUSTOMER' | 'OPERATOR'
  fullName: string
  mobile: string
}

export interface PriceEstimateRequestDto {
  pageCounts: number[]
  colorMode: BackendColorMode
  pageSelection: BackendPageSelection
  customPageRange?: string | null
  copies: number
  printSides: BackendPrintSides
}

export interface PriceEstimateResponseDto {
  documentCount: number
  totalSourcePages: number
  selectedPagesTotal: number
  copies: number
  colorMode: BackendColorMode
  printSides: BackendPrintSides
  ratePerSide: number
  printedSides: number
  estimatedSheets: number
  subtotal: number
  minimumOrderAmount: number
  minimumOrderAdjustment: number
  meetsMinimum: boolean
  finalTotal: number
}

export interface OrderDocumentResponseDto {
  id: number
  originalFilename: string
  contentType: string
  sizeBytes: number
  pageCount: number
  createdAt: string
}

export interface OrderStatusHistoryResponseDto {
  fromStatus: BackendOrderStatus | null
  toStatus: BackendOrderStatus
  note: string
  actorRole: string
  createdAt: string
}

export interface OrderSummaryResponseDto {
  orderCode: string
  orderStatus: BackendOrderStatus
  paymentStatus: BackendPaymentStatus
  colorMode: BackendColorMode
  pageSelection: BackendPageSelection
  copies: number
  printSides: BackendPrintSides
  documentCount: number
  printedSides: number
  estimatedSheets: number
  finalTotal: number
  createdAt: string
}

export interface OrderDetailResponseDto {
  orderCode: string
  orderStatus: BackendOrderStatus
  paymentStatus: BackendPaymentStatus
  colorMode: BackendColorMode
  pageSelection: BackendPageSelection
  customPageRange: string | null
  copies: number
  printSides: BackendPrintSides
  documentCount: number
  totalSourcePages: number
  selectedPagesTotal: number
  printedSides: number
  estimatedSheets: number
  ratePerSide: number
  subtotal: number
  minimumOrderAdjustment: number
  finalTotal: number
  cancelReason: string | null
  publicPickupArea: string
  privatePickupAddress: string | null
  privatePickupInstructions: string | null
  businessHours: string
  createdAt: string
  updatedAt: string
  documents: OrderDocumentResponseDto[]
  statusHistory: OrderStatusHistoryResponseDto[]
}

export interface CreatePaymentResponseDto {
  orderCode: string
  provider: string
  providerOrderId: string
  amount: number
  currency: string
  mock: boolean
}

export interface OperatorDashboardResponseDto {
  todaysOrders: number
  awaitingProcessing: number
  processing: number
  readyForPickup: number
  todaysVerifiedRevenue: number
  totalCustomers: number
}

export interface OperatorOrderDetailResponseDto {
  orderCode: string
  customerId: number
  customerName: string | null
  customerMobile: string
  orderStatus: BackendOrderStatus
  paymentStatus: BackendPaymentStatus
  paymentProvider: string | null
  paymentMethod: string | null
  providerPaymentId: string | null
  colorMode: BackendColorMode
  pageSelection: BackendPageSelection
  customPageRange: string | null
  copies: number
  printSides: BackendPrintSides
  documentCount: number
  totalSourcePages: number
  selectedPagesTotal: number
  printedSides: number
  estimatedSheets: number
  ratePerSide: number
  subtotal: number
  minimumOrderAdjustment: number
  finalTotal: number
  cancelReason: string | null
  createdAt: string
  updatedAt: string
  documents: OrderDocumentResponseDto[]
  statusHistory: OrderStatusHistoryResponseDto[]
}

export interface PageResponseDto<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface OperatorCustomerSummaryResponseDto {
  id: number
  fullName: string | null
  mobile: string
  email: string | null
  totalOrders: number
  totalVerifiedSpent: number
  createdAt: string
}

export interface OperatorCustomerDetailResponseDto {
  id: number
  fullName: string | null
  mobile: string
  email: string | null
  totalOrders: number
  totalVerifiedSpent: number
  createdAt: string
  orders: OrderSummaryResponseDto[]
}

export interface OperatorReportsResponseDto {
  dailyVerifiedRevenue: number
  weeklyVerifiedRevenue: number
  monthlyVerifiedRevenue: number
  totalOrders: number
  paidOrders: number
  bwOrders: number
  colorOrders: number
  averageOrderValue: number
}

export interface OperatorSettingsResponseDto {
  businessName: string
  publicPickupArea: string
  privatePickupAddress: string
  privatePickupInstructions: string
  businessHours: string
  supportPhone: string | null
  whatsappNumber: string | null
  bwRatePerSide: number
  colorRatePerSide: number
  minimumOrderAmount: number
  acceptingOrders: boolean
  updatedAt: string
}

export interface UpdateBusinessSettingsRequestDto {
  publicPickupArea: string
  privatePickupAddress: string
  privatePickupInstructions: string
  businessHours: string
  supportPhone?: string | null
  whatsappNumber?: string | null
  bwRatePerSide: number
  colorRatePerSide: number
  minimumOrderAmount: number
  acceptingOrders: boolean
}

export function readCookieFromString(cookieHeader: string, name: string): string | null {
  const parts = cookieHeader.split(';')
  for (const raw of parts) {
    const [k, ...rest] = raw.trim().split('=')
    if (k === name) {
      return decodeURIComponent(rest.join('='))
    }
  }
  return null
}

function getBaseUrl(): string {
  const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env
  return (metaEnv?.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')
}

function readXsrfCookie(): string | null {
  if (typeof document === 'undefined') return null
  return readCookieFromString(document.cookie, 'XSRF-TOKEN')
}

export async function ensureCsrfToken(): Promise<string | null> {
  const existing = readXsrfCookie()
  if (existing) return existing
  await fetch(`${getBaseUrl()}/api/csrf`, {
    method: 'GET',
    credentials: 'include',
  })
  return readXsrfCookie()
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase()
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)

  const headers = new Headers(options.headers)
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  if (!isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }

  if (isMutation) {
    const xsrf = await ensureCsrfToken()
    if (xsrf) {
      headers.set('X-XSRF-TOKEN', xsrf)
    }
  }

  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  })

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') ?? ''
  const isJson = contentType.includes('application/json')

  if (!response.ok) {
    if (isJson) {
      const err = (await response.json()) as {
        message?: string
        fieldErrors?: Record<string, string>
      }
      throw new ApiError(
        response.status,
        err.message || `Request failed (${response.status}).`,
        err.fieldErrors
      )
    }
    throw new ApiError(response.status, `Request failed (${response.status}).`)
  }

  if (isJson) {
    return (await response.json()) as T
  }
  return (await response.text()) as T
}

export const publicApi = {
  getInfo: () => apiRequest<PublicBusinessInfoDto>('/api/public/info'),
}

export const customerAuthApi = {
  requestOtp: (mobile: string) =>
    apiRequest<OtpRequestResponseDto>('/api/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ mobile }),
    }),
  verifyOtp: (mobile: string, otp: string) =>
    apiRequest<CustomerProfileDto>('/api/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ mobile, otp }),
    }),
  logout: () =>
    apiRequest<void>('/api/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest<CustomerProfileDto>('/api/me'),
  updateMe: (fullName: string, email?: string) =>
    apiRequest<CustomerProfileDto>('/api/me', {
      method: 'PUT',
      body: JSON.stringify({ fullName, email: email?.trim() || null }),
    }),
}

export const pricingApi = {
  estimate: (req: PriceEstimateRequestDto) =>
    apiRequest<PriceEstimateResponseDto>('/api/orders/estimate', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
}

export const ordersApi = {
  create: (payload: {
    colorMode: BackendColorMode
    pageSelection: BackendPageSelection
    customPageRange?: string | null
    copies: number
    printSides: BackendPrintSides
  }) =>
    apiRequest<OrderDetailResponseDto>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  list: () => apiRequest<OrderSummaryResponseDto[]>('/api/orders'),
  get: (orderCode: string) =>
    apiRequest<OrderDetailResponseDto>(`/api/orders/${encodeURIComponent(orderCode)}`),
  uploadDocument: (orderCode: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiRequest<OrderDetailResponseDto>(
      `/api/orders/${encodeURIComponent(orderCode)}/documents`,
      { method: 'POST', body: form }
    )
  },
  deleteDocument: (orderCode: string, docId: number) =>
    apiRequest<OrderDetailResponseDto>(
      `/api/orders/${encodeURIComponent(orderCode)}/documents/${docId}`,
      { method: 'DELETE' }
    ),
  cancel: (orderCode: string, reason: string) =>
    apiRequest<OrderDetailResponseDto>(
      `/api/orders/${encodeURIComponent(orderCode)}/cancel`,
      { method: 'POST', body: JSON.stringify({ reason }) }
    ),
  createPayment: (orderCode: string) =>
    apiRequest<CreatePaymentResponseDto>(
      `/api/orders/${encodeURIComponent(orderCode)}/payments/create`,
      { method: 'POST' }
    ),
  verifyPayment: (
    orderCode: string,
    payload: {
      providerOrderId: string
      providerPaymentId: string
      signature: string
      paymentMethod: string
    }
  ) =>
    apiRequest<OrderDetailResponseDto>(
      `/api/orders/${encodeURIComponent(orderCode)}/payments/verify`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),
}

export const operatorAuthApi = {
  login: (identifier: string, password: string) =>
    apiRequest<OperatorProfileDto>('/api/operator/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  logout: () => apiRequest<void>('/api/operator/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest<OperatorProfileDto>('/api/operator/me'),
}

export const operatorApi = {
  getDashboard: () => apiRequest<OperatorDashboardResponseDto>('/api/operator/dashboard'),
  listOrders: (params: {
    q?: string
    status?: BackendOrderStatus
    paymentStatus?: BackendPaymentStatus
    date?: string
    includeUnpaid?: boolean
    page?: number
    size?: number
  }) => {
    const sp = new URLSearchParams()
    if (params.q) sp.set('q', params.q)
    if (params.status) sp.set('status', params.status)
    if (params.paymentStatus) sp.set('paymentStatus', params.paymentStatus)
    if (params.date) sp.set('date', params.date)
    if (params.includeUnpaid !== undefined) sp.set('includeUnpaid', String(params.includeUnpaid))
    if (params.page !== undefined) sp.set('page', String(params.page))
    if (params.size !== undefined) sp.set('size', String(params.size))
    const qs = sp.toString()
    return apiRequest<PageResponseDto<OperatorOrderDetailResponseDto>>(
      `/api/operator/orders${qs ? `?${qs}` : ''}`
    )
  },
  getOrder: (orderCode: string) =>
    apiRequest<OperatorOrderDetailResponseDto>(`/api/operator/orders/${encodeURIComponent(orderCode)}`),
  updateStatus: (orderCode: string, status: BackendOrderStatus, note?: string) =>
    apiRequest<OperatorOrderDetailResponseDto>(
      `/api/operator/orders/${encodeURIComponent(orderCode)}/status`,
      { method: 'POST', body: JSON.stringify({ status, note }) }
    ),
  cancelOrder: (orderCode: string, reason: string) =>
    apiRequest<OperatorOrderDetailResponseDto>(
      `/api/operator/orders/${encodeURIComponent(orderCode)}/cancel`,
      { method: 'POST', body: JSON.stringify({ reason }) }
    ),
  downloadDocumentUrl: (orderCode: string, docId: number) =>
    `${getBaseUrl()}/api/operator/orders/${encodeURIComponent(orderCode)}/documents/${docId}/download`,
  listCustomers: (q?: string) =>
    apiRequest<OperatorCustomerSummaryResponseDto[]>(
      `/api/operator/customers${q ? `?q=${encodeURIComponent(q)}` : ''}`
    ),
  getCustomer: (customerId: number) =>
    apiRequest<OperatorCustomerDetailResponseDto>(`/api/operator/customers/${customerId}`),
  getReports: () => apiRequest<OperatorReportsResponseDto>('/api/operator/reports'),
  getSettings: () => apiRequest<OperatorSettingsResponseDto>('/api/operator/settings'),
  updateSettings: (payload: UpdateBusinessSettingsRequestDto) =>
    apiRequest<OperatorSettingsResponseDto>('/api/operator/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
}

export function mapBackendOrderStatus(status: BackendOrderStatus): import('../types').OrderStatus {
  return status.toLowerCase() as import('../types').OrderStatus
}

export function mapBackendPaymentStatus(status: BackendPaymentStatus): import('../types').PaymentStatus {
  return status.toLowerCase() as import('../types').PaymentStatus
}

export function toBackendColorMode(mode: 'bw' | 'color'): BackendColorMode {
  return mode === 'color' ? 'COLOR' : 'BW'
}

export function toBackendPageSelection(sel: 'all' | 'custom'): BackendPageSelection {
  return sel === 'custom' ? 'CUSTOM' : 'ALL'
}

export function toBackendPrintSides(sides: 'single' | 'double'): BackendPrintSides {
  return sides === 'double' ? 'DOUBLE' : 'SINGLE'
}
