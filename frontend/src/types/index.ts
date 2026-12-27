export type ColorMode = 'bw' | 'color'
export type PageSelection = 'all' | 'custom'
export type PrintSides = 'single' | 'double'

export type OrderStatus =
  | 'awaiting_payment'
  | 'paid'
  | 'processing'
  | 'ready_for_pickup'
  | 'collected'
  | 'cancelled'
  | 'refund_pending'

export type PaymentStatus = 'pending' | 'verified' | 'failed' | 'refund_pending' | 'refunded'

/**
 * Common order-level printing preferences.
 * One set of preferences applies uniformly to every PDF in an order.
 */
export interface PrintPreferences {
  colorMode: ColorMode
  pageSelection: PageSelection
  customPageRange: string
  copies: number
  sides: PrintSides
}

export interface UploadedDocument {
  id: string
  name: string
  sizeBytes: number
  /** Mock page count preview until PDFBox counts pages server-side on upload. */
  pageCount: number
  uploadProgress: number
  status: 'uploading' | 'ready' | 'error'
  errorMessage?: string
  /** Browser File object for real multipart upload during checkout. */
  file?: File
}

export interface PriceBreakdown {
  documentCount: number
  totalSourcePages: number
  selectedPagesPerDocument: number
  selectedPagesTotal: number
  copies: number
  colorMode: ColorMode
  sides: PrintSides
  ratePerSide: number
  printedSides: number
  estimatedSheets: number
  subtotal: number
  minimumOrderAmount: number
  minimumOrderAdjustment: number
  meetsMinimum: boolean
  finalTotal: number
  rangeError: string | null
}

export interface StatusHistoryEvent {
  status: OrderStatus
  timestamp: string
  note: string
  actor: string
}

/**
 * Optional future Version 2.0 partner reference.
 * In Version 1.0, orders are fulfilled by the single family-operated pickup point.
 */
export interface PartnerRef {
  id: string
  name: string
  area: string
}

export interface Order {
  id: string
  customerId: string
  customerName: string
  customerMobile: string
  createdAt: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: 'UPI' | 'Card' | 'Net Banking'
  razorpayPaymentId?: string
  documents: UploadedDocument[]
  preferences: PrintPreferences
  price: PriceBreakdown
  cancelReason?: string
  statusHistory: StatusHistoryEvent[]
  partner?: PartnerRef
}

export interface Customer {
  id: string
  name: string
  mobile: string
  email?: string
  joinedAt: string
  totalOrders: number
  totalSpent: number
  lastOrderAt: string
}

export interface OperatorSettings {
  businessName: string
  businessHours: string
  /** Public neighbourhood label shown before payment is confirmed. */
  publicPickupArea: string
  /** Private residential address revealed only after confirmed payment. */
  pickupAddress: string
  pickupInstructions: string
  supportPhone: string
  whatsappNumber: string
  acceptingOrders: boolean
  operatorName: string
  operatorMobile: string
}

export interface ToastMessage {
  id: string
  variant: 'success' | 'error' | 'info' | 'warning'
  title: string
  description?: string
}
