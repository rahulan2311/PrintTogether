import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, ShieldAlert } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Logo } from '../../components/ui/Logo'
import { useAppState } from '../../context/AppStateContext'
import { ApiError, operatorAuthApi } from '../../lib/api'

export function OperatorLoginPage() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { setOperator, showToast } = useAppState()
  const navigate = useNavigate()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!identifier.trim()) {
      setError('Enter your operator mobile number.')
      return
    }
    if (!password.trim()) {
      setError('Enter your operator password.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const profile = await operatorAuthApi.login(identifier.trim(), password)
      setOperator(profile)
      showToast({
        variant: 'success',
        title: 'Operator signed in',
        description: `Welcome back, ${profile.fullName}.`,
      })
      navigate('/operator/dashboard')
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Invalid operator credentials. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ambient-bg flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="mb-7">
        <Logo />
      </div>

      <Card padding="lg" className="w-full max-w-md">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECEEFE] text-[#6575E8]">
          <Lock className="h-5.5 w-5.5" aria-hidden="true" />
        </div>
        <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-[#20243A]">
          Operator Sign In
        </h1>
        <p className="mt-1 text-sm text-[#68708A]">
          Private console for PrintTogether operators. Public registration is disabled.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <Input
            label="Operator mobile number"
            placeholder="9876500100"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value)
              if (error) setError('')
            }}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (error) setError('')
            }}
            error={error}
          />

          <Button type="submit" fullWidth size="lg" loading={loading}>
            Sign In to Console
          </Button>
        </form>

        <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#FDF4E3] p-3 text-xs text-[#8E5D0D]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Protected by Spring Security HttpOnly server sessions and role-based access control.
          </span>
        </div>

        <p className="mt-5 text-center text-xs text-[#68708A]">
          <Link to="/" className="font-semibold text-[#6575E8] hover:underline">
            &larr; Back to Customer Site
          </Link>
        </p>
      </Card>
    </div>
  )
}
