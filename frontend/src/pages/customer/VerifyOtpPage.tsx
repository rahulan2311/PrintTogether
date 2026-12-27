import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, KeyRound, UserPlus } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { useAppState } from '../../context/AppStateContext'
import { ApiError, customerAuthApi } from '../../lib/api'

export function VerifyOtpPage() {
  const { pendingMobile, setCustomerFromProfile, updateCustomerProfile, showToast } = useAppState()
  const navigate = useNavigate()
  const displayMobile = pendingMobile || ''

  const [step, setStep] = useState<'otp' | 'profile'>('otp')
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [resendTimer, setResendTimer] = useState(30)
  const [expiryTimer, setExpiryTimer] = useState(300)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [profileError, setProfileError] = useState('')

  useEffect(() => {
    if (step !== 'otp') return
    const timer = window.setInterval(() => {
      setResendTimer((t) => Math.max(0, t - 1))
      setExpiryTimer((t) => Math.max(0, t - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [step])

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }

  const isExpired = expiryTimer <= 0

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault()
    if (!displayMobile) {
      setOtpError('Please enter your mobile number first.')
      navigate('/login')
      return
    }
    if (isExpired) {
      setOtpError('This OTP has expired. Click "Resend OTP" to request a new code.')
      return
    }
    if (!/^\d{6}$/.test(otp)) {
      setOtpError('Enter a valid 6-digit OTP code.')
      return
    }
    setOtpError('')
    setVerifying(true)
    try {
      const profile = await customerAuthApi.verifyOtp(displayMobile, otp)
      setCustomerFromProfile(profile)
      if (profile.profileComplete) {
        showToast({
          variant: 'success',
          title: 'Welcome back',
          description: `Signed in as ${profile.fullName}.`,
        })
        navigate('/dashboard')
        return
      }
      setStep('profile')
      showToast({
        variant: 'success',
        title: 'Mobile verified',
        description: 'Complete your profile to finish signing in.',
      })
    } catch (err) {
      setOtpError(err instanceof ApiError ? err.message : 'OTP verification failed.')
    } finally {
      setVerifying(false)
    }
  }

  const handleResend = async () => {
    if (!displayMobile) {
      navigate('/login')
      return
    }
    try {
      const res = await customerAuthApi.requestOtp(displayMobile)
      setResendTimer(res.resendAfterSeconds)
      setExpiryTimer(res.expiresInSeconds)
      setOtp('')
      setOtpError('')
      showToast({ variant: 'info', title: 'OTP resent', description: `Sent to ${res.mobile}.` })
    } catch (err) {
      setOtpError(err instanceof ApiError ? err.message : 'Could not resend OTP.')
    }
  }

  const handleCompleteProfile = async (e: FormEvent) => {
    e.preventDefault()
    if (fullName.trim().length < 2) {
      setProfileError('Please enter your full name (at least 2 characters).')
      return
    }
    setProfileError('')
    try {
      const updated = await updateCustomerProfile(fullName.trim(), email.trim() || undefined)
      showToast({
        variant: 'success',
        title: 'Welcome to PrintTogether',
        description: `Signed in as ${updated.fullName}.`,
      })
      navigate('/dashboard')
    } catch (err) {
      setProfileError(err instanceof ApiError ? err.message : 'Could not save profile.')
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:py-20">
      <Card padding="lg">
        {step === 'otp' ? (
          <>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#68708A] hover:text-[#6575E8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Change mobile number
            </Link>

            <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECEEFE] text-[#6575E8]">
              <KeyRound className="h-5.5 w-5.5" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-[#20243A]">
              Verify OTP
            </h1>
            <p className="mt-1.5 text-sm text-[#68708A]">
              Enter the 6-digit code sent to <strong className="text-[#20243A]">+91 {displayMobile}</strong>.
            </p>

            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5" noValidate>
              <Input
                label="6-digit OTP"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  if (otpError) setOtpError('')
                }}
                error={otpError}
                hint="Mock tip: enter 123456 to succeed, or 000000 to preview error state."
                className="text-center text-lg font-bold tracking-[0.35em] tabular-nums"
              />

              <Button type="submit" fullWidth size="lg" loading={verifying}>
                Verify &amp; Continue
              </Button>
            </form>

            <div className="mt-5 flex flex-col items-center gap-1.5 text-center text-sm text-[#68708A]">
              <p className={`text-xs font-semibold ${isExpired ? 'text-[#C63641]' : 'text-[#68708A]'}`}>
                {isExpired
                  ? 'OTP expired — please resend a new code.'
                  : `OTP expires in ${formatCountdown(expiryTimer)}`}
              </p>
              {resendTimer > 0 ? (
                <span>
                  Resend OTP in <strong className="text-[#20243A] tabular-nums">0:{String(resendTimer).padStart(2, '0')}</strong>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  className="font-semibold text-[#6575E8] hover:underline cursor-pointer"
                >
                  Resend OTP
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2A358A]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>+91 {displayMobile} verified</span>
            </div>
            <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECEEFE] text-[#6575E8]">
              <UserPlus className="h-5.5 w-5.5" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-[#20243A]">
              Complete your profile
            </h1>
            <p className="mt-1.5 text-sm text-[#68708A]">
              We use your name to label your pickup bag accurately.
            </p>

            <form onSubmit={handleCompleteProfile} className="mt-6 space-y-4" noValidate>
              <Input
                label="Full name"
                placeholder="e.g. Ananya Verma"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value)
                  if (profileError) setProfileError('')
                }}
                error={profileError}
              />
              <Input
                label="Email address (optional)"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                hint="For future digital receipts."
              />
              <Button type="submit" fullWidth size="lg">
                Save &amp; Go to Dashboard
              </Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
