import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Smartphone } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { useAppState } from '../../context/AppStateContext'
import { ApiError, customerAuthApi } from '../../lib/api'

export function LoginPage() {
  const [mobile, setMobile] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { setPendingMobile, showToast } = useAppState()
  const navigate = useNavigate()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const digits = mobile.replace(/\D/g, '')
    if (digits.length !== 10 || !/^[6-9]/.test(digits)) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6–9.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await customerAuthApi.requestOtp(digits)
      setPendingMobile(digits)
      showToast({
        variant: 'info',
        title: 'OTP sent',
        description: `Verification code generated for ${res.mobile}.`,
      })
      navigate('/verify-otp')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send OTP right now.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:py-20">
      <Card padding="lg">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECEEFE] text-[#6575E8]">
          <Smartphone className="h-5.5 w-5.5" aria-hidden="true" />
        </div>
        <h1 className="font-display mt-5 text-2xl font-extrabold tracking-tight text-[#20243A]">
          Login with Mobile OTP
        </h1>
        <p className="mt-1.5 text-sm text-[#68708A]">
          Enter your Indian mobile number to access your orders and faster checkout.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <Input
            label="Mobile number"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="9876543210"
            prefix={<span className="font-semibold text-[#20243A]">+91</span>}
            value={mobile}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10)
              setMobile(cleaned)
              if (error) setError('')
            }}
            error={error}
            hint="We'll send a 6-digit verification code to verify your mobile number."
          />

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={loading}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Send OTP
          </Button>
        </form>

        <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#F4F5FA] p-3 text-xs text-[#68708A]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#6575E8]" aria-hidden="true" />
          <span>Protected by server-side HttpOnly sessions. Live SMS delivery activates after DLT approval.</span>
        </div>

        <p className="mt-5 text-center text-xs text-[#68708A]">
          Print operator?{' '}
          <Link to="/operator/login" className="font-semibold text-[#6575E8] hover:underline">
            Operator Login
          </Link>
        </p>
      </Card>
    </div>
  )
}
