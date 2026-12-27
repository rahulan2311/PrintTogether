import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { User } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { EmptyState } from '../../components/ui/EmptyState'
import { useAppState } from '../../context/AppStateContext'
import { ApiError } from '../../lib/api'

export function ProfilePage() {
  const { customer, updateCustomerProfile, showToast } = useAppState()
  const [name, setName] = useState(customer?.name ?? '')
  const [email, setEmail] = useState(customer?.email ?? '')
  const [error, setError] = useState('')

  if (!customer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<User className="h-6 w-6" />}
          title="Sign in to view your profile"
          description="Use the mock Mobile OTP login flow to create or manage your customer profile."
          action={
            <Link to="/login">
              <Button>Login with Mobile OTP</Button>
            </Link>
          }
        />
      </div>
    )
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.')
      return
    }
    setError('')
    try {
      await updateCustomerProfile(name, email)
      showToast({ variant: 'success', title: 'Profile updated', description: 'Saved to your account.' })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update profile.')
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#20243A]">
        Your Profile
      </h1>
      <p className="mt-1 text-sm text-[#68708A]">
        Update your display name and optional email for order receipts.
      </p>

      <Card padding="lg" className="mt-6">
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Mobile number" value={customer.mobile} disabled hint="Verified via OTP (mock)." />
          <Input
            label="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={error}
          />
          <Input
            label="Email address (optional)"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <div className="pt-2">
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
