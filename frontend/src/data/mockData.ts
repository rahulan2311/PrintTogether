import type { Customer, OperatorSettings, Order } from '../types/index.ts'
import { calculatePriceSummary } from '../lib/pricing.ts'

export const INITIAL_OPERATOR_SETTINGS: OperatorSettings = {
  businessName: 'PrintTogether',
  businessHours: '6:00 AM – 12:00 Midnight (Daily)',
  publicPickupArea: 'Home pickup available in Tambaram West.',
  pickupAddress: 'House No. 42, 3rd Cross, Tambaram West, Chennai (Mock Private Address)',
  pickupInstructions:
    'Show your Order ID at the front gate pickup desk. Orders are kept neatly bagged and ready once status shows "Ready for Pickup". No delivery or time-slot booking is required.',
  supportPhone: '+91 98765 00100',
  whatsappNumber: '+91 98765 00100',
  acceptingOrders: true,
  operatorName: 'Rohan Sharma (Operator)',
  operatorMobile: '+91 98765 00100',
}

export const FAQ_ITEMS = [
  {
    q: 'How does pricing work?',
    a: 'Black & White prints cost ₹3 per printed side, and Colour prints cost ₹10 per printed side. The minimum order total is ₹10. For double-sided printing, each side is counted separately while physical paper sheets are halved.',
  },
  {
    q: 'Can I upload multiple PDFs with different settings in one order?',
    a: 'In PrintTogether Version 1.0, one common set of printing preferences (colour mode, page range, copies, and single/double-sided) applies to every PDF in an order. To use different settings, simply place a second order.',
  },
  {
    q: 'Do you offer home delivery or pickup time slots?',
    a: 'No. PrintTogether is a family-operated neighbourhood pickup service. Once your order status changes to Ready for Pickup, you can collect it anytime during our operating hours (6:00 AM – 12:00 midnight).',
  },
  {
    q: 'What file formats are accepted?',
    a: 'Currently we accept PDF documents only so that page formatting, fonts, and layout match exactly when printed.',
  },
  {
    q: 'How do I pay for my order?',
    a: 'Orders are paid online using UPI, Debit/Credit Cards, or Net Banking via Razorpay (UI placeholder in Phase 2). Orders enter the print queue once payment is verified.',
  },
  {
    q: 'What if I need to cancel an order?',
    a: 'Orders can be cancelled before printing begins. Refund requests move to "Refund Pending" status while our operator reviews and completes the reversal.',
  },
]

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'CUST-101',
    name: 'Ananya Verma',
    mobile: '+91 98450 11223',
    email: 'ananya.verma@example.com',
    joinedAt: '2026-10-12T09:15:00+05:30',
    totalOrders: 6,
    totalSpent: 412,
    lastOrderAt: '2026-12-25T09:20:00+05:30',
  },
  {
    id: 'CUST-102',
    name: 'Karthik Nair',
    mobile: '+91 99001 44556',
    email: 'karthik.nair@example.com',
    joinedAt: '2026-11-01T14:40:00+05:30',
    totalOrders: 3,
    totalSpent: 280,
    lastOrderAt: '2026-12-25T08:10:00+05:30',
  },
  {
    id: 'CUST-103',
    name: 'Meera Iyer',
    mobile: '+91 97412 77889',
    joinedAt: '2026-11-18T18:05:00+05:30',
    totalOrders: 4,
    totalSpent: 196,
    lastOrderAt: '2026-12-24T21:15:00+05:30',
  },
  {
    id: 'CUST-104',
    name: 'Siddharth Rao',
    mobile: '+91 96111 33445',
    email: 'sid.rao@example.com',
    joinedAt: '2026-12-03T11:30:00+05:30',
    totalOrders: 2,
    totalSpent: 110,
    lastOrderAt: '2026-12-24T17:45:00+05:30',
  },
  {
    id: 'CUST-105',
    name: 'Priya Menon',
    mobile: '+91 98802 66778',
    joinedAt: '2026-12-10T07:50:00+05:30',
    totalOrders: 1,
    totalSpent: 30,
    lastOrderAt: '2026-12-23T19:00:00+05:30',
  },
]

function buildMockOrder(
  base: Omit<Order, 'price'>
): Order {
  return {
    ...base,
    price: calculatePriceSummary(base.documents, base.preferences),
  }
}

export const INITIAL_MOCK_ORDERS: Order[] = [
  buildMockOrder({
    id: 'PT-2026-1042',
    customerId: 'CUST-101',
    customerName: 'Ananya Verma',
    customerMobile: '+91 98450 11223',
    createdAt: '2026-12-25T09:20:00+05:30',
    status: 'processing',
    paymentStatus: 'verified',
    paymentMethod: 'UPI',
    razorpayPaymentId: 'pay_mock_98K1a2b3',
    documents: [
      { id: 'doc-1', name: 'DBMS_Module_4_Notes.pdf', sizeBytes: 1_842_000, pageCount: 12, uploadProgress: 100, status: 'ready' },
      { id: 'doc-2', name: 'Lab_Assignment_Cover.pdf', sizeBytes: 412_000, pageCount: 2, uploadProgress: 100, status: 'ready' },
    ],
    preferences: {
      colorMode: 'bw',
      pageSelection: 'all',
      customPageRange: '',
      copies: 1,
      sides: 'double',
    },
    statusHistory: [
      { status: 'awaiting_payment', timestamp: '2026-12-25T09:20:00+05:30', note: 'Order created (mock)', actor: 'Customer' },
      { status: 'paid', timestamp: '2026-12-25T09:21:00+05:30', note: 'Payment verified via UPI (mock)', actor: 'System' },
      { status: 'processing', timestamp: '2026-12-25T09:30:00+05:30', note: 'Printing started on Home Printer #1', actor: 'Operator' },
    ],
  }),
  buildMockOrder({
    id: 'PT-2026-1041',
    customerId: 'CUST-102',
    customerName: 'Karthik Nair',
    customerMobile: '+91 99001 44556',
    createdAt: '2026-12-25T08:10:00+05:30',
    status: 'ready_for_pickup',
    paymentStatus: 'verified',
    paymentMethod: 'Card',
    razorpayPaymentId: 'pay_mock_77Z9x8c7',
    documents: [
      { id: 'doc-3', name: 'Architecture_Portfolio_Deck.pdf', sizeBytes: 4_250_000, pageCount: 8, uploadProgress: 100, status: 'ready' },
    ],
    preferences: {
      colorMode: 'color',
      pageSelection: 'all',
      customPageRange: '',
      copies: 1,
      sides: 'single',
    },
    statusHistory: [
      { status: 'awaiting_payment', timestamp: '2026-12-25T08:10:00+05:30', note: 'Order created (mock)', actor: 'Customer' },
      { status: 'paid', timestamp: '2026-12-25T08:11:00+05:30', note: 'Payment verified via Card (mock)', actor: 'System' },
      { status: 'processing', timestamp: '2026-12-25T08:18:00+05:30', note: 'Started colour printing', actor: 'Operator' },
      { status: 'ready_for_pickup', timestamp: '2026-12-25T08:32:00+05:30', note: 'Packed and ready at home pickup desk', actor: 'Operator' },
    ],
  }),
  buildMockOrder({
    id: 'PT-2026-1040',
    customerId: 'CUST-103',
    customerName: 'Meera Iyer',
    customerMobile: '+91 97412 77889',
    createdAt: '2026-12-25T07:45:00+05:30',
    status: 'paid',
    paymentStatus: 'verified',
    paymentMethod: 'UPI',
    razorpayPaymentId: 'pay_mock_55M2n4p6',
    documents: [
      { id: 'doc-4', name: 'Rental_Agreement_Draft.pdf', sizeBytes: 620_000, pageCount: 6, uploadProgress: 100, status: 'ready' },
    ],
    preferences: {
      colorMode: 'bw',
      pageSelection: 'all',
      customPageRange: '',
      copies: 2,
      sides: 'single',
    },
    statusHistory: [
      { status: 'awaiting_payment', timestamp: '2026-12-25T07:45:00+05:30', note: 'Order created (mock)', actor: 'Customer' },
      { status: 'paid', timestamp: '2026-12-25T07:46:00+05:30', note: 'Payment verified via UPI (mock)', actor: 'System' },
    ],
  }),
  buildMockOrder({
    id: 'PT-2026-1039',
    customerId: 'CUST-101',
    customerName: 'Ananya Verma',
    customerMobile: '+91 98450 11223',
    createdAt: '2026-12-24T19:15:00+05:30',
    status: 'collected',
    paymentStatus: 'verified',
    paymentMethod: 'UPI',
    razorpayPaymentId: 'pay_mock_31K9j8h7',
    documents: [
      { id: 'doc-5', name: 'Operating_Systems_Cheatsheet.pdf', sizeBytes: 980_000, pageCount: 10, uploadProgress: 100, status: 'ready' },
    ],
    preferences: {
      colorMode: 'bw',
      pageSelection: 'custom',
      customPageRange: '1-6',
      copies: 2,
      sides: 'double',
    },
    statusHistory: [
      { status: 'awaiting_payment', timestamp: '2026-12-24T19:15:00+05:30', note: 'Order created (mock)', actor: 'Customer' },
      { status: 'paid', timestamp: '2026-12-24T19:16:00+05:30', note: 'Payment verified', actor: 'System' },
      { status: 'processing', timestamp: '2026-12-24T19:20:00+05:30', note: 'Printing in progress', actor: 'Operator' },
      { status: 'ready_for_pickup', timestamp: '2026-12-24T19:28:00+05:30', note: 'Ready at pickup desk', actor: 'Operator' },
      { status: 'collected', timestamp: '2026-12-24T20:05:00+05:30', note: 'Collected by customer', actor: 'Operator' },
    ],
  }),
  buildMockOrder({
    id: 'PT-2026-1038',
    customerId: 'CUST-104',
    customerName: 'Siddharth Rao',
    customerMobile: '+91 96111 33445',
    createdAt: '2026-12-24T17:45:00+05:30',
    status: 'refund_pending',
    paymentStatus: 'refund_pending',
    paymentMethod: 'Net Banking',
    razorpayPaymentId: 'pay_mock_22R4t6y8',
    documents: [
      { id: 'doc-6', name: 'Event_Flyer_A4.pdf', sizeBytes: 2_310_000, pageCount: 2, uploadProgress: 100, status: 'ready' },
    ],
    preferences: {
      colorMode: 'color',
      pageSelection: 'all',
      customPageRange: '',
      copies: 3,
      sides: 'single',
    },
    cancelReason: 'Customer uploaded outdated version and requested cancellation before printing.',
    statusHistory: [
      { status: 'awaiting_payment', timestamp: '2026-12-24T17:45:00+05:30', note: 'Order created (mock)', actor: 'Customer' },
      { status: 'paid', timestamp: '2026-12-24T17:46:00+05:30', note: 'Payment verified', actor: 'System' },
      { status: 'refund_pending', timestamp: '2026-12-24T17:52:00+05:30', note: 'Cancelled before printing; refund initiated (mock)', actor: 'Operator' },
    ],
  }),
  buildMockOrder({
    id: 'PT-2026-1037',
    customerId: 'CUST-105',
    customerName: 'Priya Menon',
    customerMobile: '+91 98802 66778',
    createdAt: '2026-12-23T19:00:00+05:30',
    status: 'cancelled',
    paymentStatus: 'refunded',
    paymentMethod: 'UPI',
    razorpayPaymentId: 'pay_mock_11Q2w3e4',
    documents: [
      { id: 'doc-7', name: 'Resume_2026_Final.pdf', sizeBytes: 215_000, pageCount: 2, uploadProgress: 100, status: 'ready' },
    ],
    preferences: {
      colorMode: 'bw',
      pageSelection: 'all',
      customPageRange: '',
      copies: 5,
      sides: 'single',
    },
    cancelReason: 'Customer no longer needed prints.',
    statusHistory: [
      { status: 'awaiting_payment', timestamp: '2026-12-23T19:00:00+05:30', note: 'Order created (mock)', actor: 'Customer' },
      { status: 'cancelled', timestamp: '2026-12-23T19:10:00+05:30', note: 'Cancelled by customer', actor: 'Customer' },
    ],
  }),
]

export const REPORT_DAILY_SERIES = [
  { label: 'Mon', revenue: 210, orders: 6 },
  { label: 'Tue', revenue: 340, orders: 9 },
  { label: 'Wed', revenue: 275, orders: 7 },
  { label: 'Thu', revenue: 420, orders: 11 },
  { label: 'Fri', revenue: 380, orders: 10 },
  { label: 'Sat', revenue: 510, orders: 14 },
  { label: 'Today', revenue: 158, orders: 3 },
]

export const REPORT_SUMMARY = {
  dailyRevenue: 158,
  weeklyRevenue: 2293,
  monthlyRevenue: 9640,
  totalOrdersMonth: 248,
  bwOrdersMonth: 184,
  colorOrdersMonth: 64,
  avgOrderValue: 39,
}
