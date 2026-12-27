import type { OperatorSettings } from '../types/index.ts'

/**
 * Fallback defaults used only before GET /api/public/info finishes loading.
 * Live values are always served by the backend database.
 */
export const INITIAL_OPERATOR_SETTINGS: OperatorSettings = {
  businessName: 'PrintTogether',
  businessHours: '6:00 AM – 12:00 Midnight (Daily)',
  publicPickupArea: 'Home pickup available in Tambaram West.',
  pickupAddress: '',
  pickupInstructions: '',
  supportPhone: '+91 98765 00100',
  whatsappNumber: '+91 98765 00100',
  acceptingOrders: true,
  operatorName: 'PrintTogether Operator',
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
    a: 'Currently we accept PDF documents only (up to 10 PDFs per order, 25 MB per file, 100 MB total) so that page formatting, fonts, and layout match exactly when printed.',
  },
  {
    q: 'How do I pay for my order?',
    a: 'Orders are paid online using UPI, Debit/Credit Cards, or Net Banking. Orders enter the printing queue only after server-side payment verification succeeds.',
  },
  {
    q: 'What if I need to cancel an order?',
    a: 'Orders can be cancelled before printing begins. Paid orders move to Refund Pending status while the operator completes the reversal.',
  },
]
