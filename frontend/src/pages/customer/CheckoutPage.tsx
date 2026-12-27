import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  Smartphone,
  Upload,
} from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/EmptyState'
import { PriceSummaryCard } from '../../components/PriceSummaryCard'
import { useAppState } from '../../context/AppStateContext'
import {
  ApiError,
  ordersApi,
  toBackendColorMode,
  toBackendPageSelection,
  toBackendPrintSides,
  type OrderDetailResponseDto,
} from '../../lib/api'
import { formatCurrency, formatFileSize } from '../../lib/pricing'
import type { Order } from '../../types'

type PaymentPhase = 'review' | 'processing' | 'success' | 'failure'

export function CheckoutPage() {
  const {
    customer,
    authChecked,
    draftDocuments,
    preferences,
    priceSummary,
    settings,
    resetDraftOrder,
    showToast,
  } = useAppState()

  const navigate = useNavigate()
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('UPI')
  const [phase, setPhase] = useState<PaymentPhase>('review')
  const [statusMessage, setStatusMessage] = useState('Creating your order...')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [createdOrder, setCreatedOrder] = useState<OrderDetailResponseDto | null>(null)
  const [mockPaymentRef, setMockPaymentRef] = useState<string | null>(null)

  if (phase === 'review' && draftDocuments.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Upload className="h-6 w-6" />}
          title="No PDFs selected yet"
          description="Upload at least one PDF and configure your order-level printing preferences before checking out."
          action={
            <Link to="/upload">
              <Button>Go to Upload &amp; Print</Button>
            </Link>
          }
        />
      </div>
    )
  }

  const runDevPaymentFlow = async (shouldSucceed: boolean) => {
    if (!customer) {
      showToast({
        variant: 'warning',
        title: 'Sign in required',
        description: 'Please verify your mobile number with OTP before placing an order.',
      })
      navigate('/login')
      return
    }

    const missingFiles = draftDocuments.filter((d) => !d.file)
    if (missingFiles.length > 0) {
      setErrorMessage(
        'One or more documents are missing file data. Please re-select your PDFs on the Upload page.'
      )
      return
    }

    setErrorMessage(null)
    setPhase('processing')

    let orderCode: string | null = null
    try {
      setStatusMessage('Creating order with shared print preferences...')
      const initialOrder = await ordersApi.create({
        colorMode: toBackendColorMode(preferences.colorMode),
        pageSelection: toBackendPageSelection(preferences.pageSelection),
        customPageRange:
          preferences.pageSelection === 'custom' ? preferences.customPageRange.trim() : null,
        copies: preferences.copies,
        printSides: toBackendPrintSides(preferences.sides),
      })
      orderCode = initialOrder.orderCode

      for (let i = 0; i < draftDocuments.length; i += 1) {
        const doc = draftDocuments[i]
        if (!doc.file) continue
        setStatusMessage(
          `Uploading PDF ${i + 1} of ${draftDocuments.length}: ${doc.name}...`
        )
        await ordersApi.uploadDocument(orderCode, doc.file)
      }

      setStatusMessage('Creating payment order (dev mock gateway)...')
      const paymentInit = await ordersApi.createPayment(orderCode)
      const paymentId = `mock_pay_${Date.now()}`
      setMockPaymentRef(paymentId)

      setStatusMessage('Verifying payment signature with server...')
      const verifiedOrder = await ordersApi.verifyPayment(orderCode, {
        providerOrderId: paymentInit.providerOrderId,
        providerPaymentId: paymentId,
        signature: shouldSucceed ? 'mock_valid_signature' : 'invalid_mock_signature',
        paymentMethod,
      })

      setCreatedOrder(verifiedOrder)
      setPhase('success')
      resetDraftOrder()
      showToast({
        variant: 'success',
        title: 'Payment verified (dev mock)',
        description: `Order ${verifiedOrder.orderCode} is now Paid and queued for printing.`,
      })
    } catch (err) {
      if (!shouldSucceed && orderCode && err instanceof ApiError) {
        try {
          const latest = await ordersApi.get(orderCode)
          setCreatedOrder(latest)
          setPhase('failure')
          showToast({
            variant: 'error',
            title: 'Payment verification failed (dev mock)',
            description: 'The server rejected the invalid signature. Order remains Awaiting Payment.',
          })
          return
        } catch {
          // Fall through to generic error message below
        }
      }

      setPhase('review')
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Could not complete checkout. Please check your connection and try again.'
      setErrorMessage(msg)
      showToast({ variant: 'error', title: 'Checkout failed', description: msg })
    }
  }

  if (phase === 'processing') {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <Card padding="lg" className="w-full space-y-4">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#6575E8]" aria-hidden="true" />
          <h1 className="font-display text-xl font-bold text-[#20243A]">Processing Order...</h1>
          <p className="text-sm text-[#68708A]">{statusMessage}</p>
        </Card>
      </div>
    )
  }

  if (phase === 'success' && createdOrder) {
    const hasPickupDetails = Boolean(createdOrder.privatePickupAddress)
    return (
      <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <Card padding="lg" className="space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ECEEFE] text-[#6575E8]">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#20243A]">
              Order Confirmed (Dev Mock Payment)
            </h1>
            <p className="mt-1.5 text-sm text-[#68708A]">
              Payment via <strong className="text-[#20243A]">{paymentMethod}</strong> was verified by the backend. No real money was charged.
            </p>
          </div>

          <div className="space-y-2 rounded-2xl border border-[#E6E9F4] bg-[#F4F5FA] p-4 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-[#68708A]">Order ID</span>
              <span className="font-bold text-[#20243A]">{createdOrder.orderCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#68708A]">Server Total</span>
              <span className="font-bold text-[#6575E8] tabular-nums">
                {formatCurrency(createdOrder.finalTotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#68708A]">Printed Sides / Sheets</span>
              <span className="font-semibold text-[#20243A] tabular-nums">
                {createdOrder.printedSides} sides · {createdOrder.estimatedSheets} sheets
              </span>
            </div>
            {mockPaymentRef && (
              <div className="flex justify-between">
                <span className="text-[#68708A]">Payment Ref</span>
                <span className="font-mono text-xs text-[#4F5670]">{mockPaymentRef}</span>
              </div>
            )}
          </div>

          {hasPickupDetails ? (
            <div className="rounded-2xl border border-[#CBD2FA] bg-[#ECEEFE] p-4 text-left text-xs leading-relaxed text-[#2A358A]">
              <p className="flex items-center gap-1.5 font-bold">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                Pickup Details Unlocked (Confirmed Paid Order)
              </p>
              <p className="mt-1.5 font-semibold">{createdOrder.privatePickupAddress}</p>
              {createdOrder.privatePickupInstructions && (
                <p className="mt-1">{createdOrder.privatePickupInstructions}</p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-[#E6E9F4] bg-[#F4F5FA] p-3.5 text-left text-xs text-[#68708A]">
              <p className="font-semibold text-[#20243A]">{createdOrder.publicPickupArea}</p>
              <p className="mt-1">Exact pickup details will appear in Order Details once confirmed.</p>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:justify-center">
            <Button onClick={() => navigate(`/orders/${createdOrder.orderCode}`)}>
              Track Order
            </Button>
            <Link to="/dashboard">
              <Button variant="outline" fullWidth>
                Go to Dashboard
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  if (phase === 'failure' && createdOrder) {
    return (
      <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <Card padding="lg" className="space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FCECEF] text-[#C63641]">
            <AlertTriangle className="h-9 w-9" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#20243A]">
              Payment Verification Failed
            </h1>
            <p className="mt-1.5 text-sm text-[#68708A]">
              Order <strong className="text-[#20243A]">{createdOrder.orderCode}</strong> remains{' '}
              <strong>Awaiting Payment</strong>. No money was debited.
            </p>
          </div>
          <div className="rounded-xl border border-[#E6E9F4] bg-[#F4F5FA] p-3.5 text-left text-xs text-[#68708A]">
            <p className="font-semibold text-[#20243A]">{createdOrder.publicPickupArea}</p>
            <p className="mt-1">Exact pickup address stays hidden until payment is confirmed.</p>
          </div>
          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:justify-center">
            <Button onClick={() => setPhase('review')}>Try Again</Button>
            <Link to={`/orders/${createdOrder.orderCode}`}>
              <Button variant="outline" fullWidth>
                View Order
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/upload"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#68708A] hover:text-[#6575E8]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Upload &amp; Preferences
      </Link>

      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#20243A]">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-[#68708A]">
        Review your PDFs, shared print settings, and complete payment using the backend dev mock gateway.
      </p>

      {errorMessage && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Files & Config Recap */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#20243A]">
                Files &amp; Printing Configuration
              </h2>
              <Badge variant="sage">
                {preferences.colorMode === 'color' ? 'Colour' : 'B&W'} ·{' '}
                {preferences.sides === 'double' ? 'Double-sided' : 'Single-sided'} ·{' '}
                {preferences.copies}x
              </Badge>
            </div>
            <ul className="divide-y divide-[#ECEFF8]">
              {draftDocuments.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-[#6575E8]" aria-hidden="true" />
                    <span className="truncate font-medium text-[#20243A]">{doc.name}</span>
                  </div>
                  <span className="shrink-0 text-xs text-[#68708A]">
                    ~{doc.pageCount}p · {formatFileSize(doc.sizeBytes)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-[#68708A]">
              Exact PDF page counts and final payable amount are calculated on the server during upload.
            </p>
          </Card>

          {/* Customer Info */}
          <Card padding="md">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#20243A]">Customer Details</h2>
              {!customer && authChecked && (
                <Link to="/login" className="text-xs font-semibold text-[#6575E8] hover:underline">
                  Login with OTP
                </Link>
              )}
            </div>
            {customer ? (
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-[#F4F5FA] p-3.5">
                  <p className="text-xs text-[#68708A]">Name</p>
                  <p className="mt-0.5 font-semibold text-[#20243A]">
                    {customer.name || 'Customer'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F4F5FA] p-3.5">
                  <p className="text-xs text-[#68708A]">Mobile</p>
                  <p className="mt-0.5 font-semibold text-[#20243A]">{customer.mobile}</p>
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-[#F2DCB0] bg-[#FDF4E3] p-4 text-xs text-[#8E5D0D]">
                Please <Link to="/login" className="font-bold underline">sign in with Mobile OTP</Link> before placing your order. Your selected PDFs stay ready in this browser tab.
              </div>
            )}
          </Card>

          {/* Pickup Privacy Notice */}
          <Card padding="md">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4.5 w-4.5 text-[#6575E8]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#20243A]">Home Pickup</h2>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#20243A]">{settings.publicPickupArea}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#68708A]">
              Exact pickup address and gate instructions are revealed only after payment is confirmed. Hours: {settings.businessHours}
            </p>
          </Card>

          {/* Payment Method */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#20243A]">Payment Method</h2>
              <Badge variant="amber">Dev Mock Gateway</Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { key: 'UPI' as const, label: 'UPI', sub: 'GPay, PhonePe, Paytm', icon: Smartphone },
                { key: 'Card' as const, label: 'Card', sub: 'Debit / Credit', icon: CreditCard },
                {
                  key: 'Net Banking' as const,
                  label: 'Net Banking',
                  sub: 'Major Indian banks',
                  icon: Landmark,
                },
              ].map((method) => {
                const Icon = method.icon
                const active = paymentMethod === method.key
                return (
                  <button
                    key={method.key}
                    type="button"
                    onClick={() => setPaymentMethod(method.key)}
                    className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#6575E8] bg-[#ECEEFE] ring-2 ring-[#6575E8]/15'
                        : 'border-[#E6E9F4] bg-white hover:border-[#A9A0F5]'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${active ? 'text-[#6575E8]' : 'text-[#68708A]'}`}
                      aria-hidden="true"
                    />
                    <p className="mt-2.5 text-sm font-bold text-[#20243A]">{method.label}</p>
                    <p className="text-[11px] text-[#68708A]">{method.sub}</p>
                  </button>
                )
              })}
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-[#F4F5FA] p-3.5 text-xs text-[#68708A]">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#6575E8]" aria-hidden="true" />
              <span>
                Uses the real backend order, PDF upload, and signature-verification APIs with the development mock payment gateway. Live Razorpay is disabled.
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                fullWidth
                disabled={!customer}
                onClick={() => runDevPaymentFlow(true)}
              >
                Pay {formatCurrency(priceSummary.finalTotal)} (Est. · Dev Mock)
              </Button>
              <Button
                variant="outline"
                size="lg"
                disabled={!customer}
                onClick={() => runDevPaymentFlow(false)}
              >
                Simulate Failure
              </Button>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <PriceSummaryCard summary={priceSummary} title="Estimated Summary" />
          </div>
        </div>
      </div>
    </div>
  )
}
