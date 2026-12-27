import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { LoadingState } from '../../components/ui/LoadingState'
import { useAppState } from '../../context/AppStateContext'
import { ApiError, operatorApi, type OperatorSettingsResponseDto } from '../../lib/api'

export function OperatorSettingsPage() {
  const { operator, refreshPublicInfo, updateSettings, showToast } = useAppState()

  const [loaded, setLoaded] = useState<OperatorSettingsResponseDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [publicPickupArea, setPublicPickupArea] = useState('')
  const [businessHours, setBusinessHours] = useState('')
  const [pickupAddress, setPickupAddress] = useState('')
  const [pickupInstructions, setPickupInstructions] = useState('')
  const [supportPhone, setSupportPhone] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [bwRatePerSide, setBwRatePerSide] = useState(3)
  const [colorRatePerSide, setColorRatePerSide] = useState(10)
  const [minimumOrderAmount, setMinimumOrderAmount] = useState(10)
  const [acceptingOrders, setAcceptingOrders] = useState(true)

  const applyDto = (dto: OperatorSettingsResponseDto) => {
    setLoaded(dto)
    setPublicPickupArea(dto.publicPickupArea)
    setBusinessHours(dto.businessHours)
    setPickupAddress(dto.privatePickupAddress)
    setPickupInstructions(dto.privatePickupInstructions)
    setSupportPhone(dto.supportPhone ?? '')
    setWhatsappNumber(dto.whatsappNumber ?? '')
    setBwRatePerSide(dto.bwRatePerSide)
    setColorRatePerSide(dto.colorRatePerSide)
    setMinimumOrderAmount(dto.minimumOrderAmount)
    setAcceptingOrders(dto.acceptingOrders)
  }

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    operatorApi
      .getSettings()
      .then((dto) => {
        if (!cancelled) applyDto(dto)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load settings.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const persist = async (nextAcceptingOrders = acceptingOrders) => {
    setSaving(true)
    setError(null)
    try {
      const updated = await operatorApi.updateSettings({
        publicPickupArea: publicPickupArea.trim(),
        privatePickupAddress: pickupAddress.trim(),
        privatePickupInstructions: pickupInstructions.trim(),
        businessHours: businessHours.trim(),
        supportPhone: supportPhone.trim() || null,
        whatsappNumber: whatsappNumber.trim() || null,
        bwRatePerSide: Number(bwRatePerSide),
        colorRatePerSide: Number(colorRatePerSide),
        minimumOrderAmount: Number(minimumOrderAmount),
        acceptingOrders: nextAcceptingOrders,
      })
      applyDto(updated)
      updateSettings({
        publicPickupArea: updated.publicPickupArea,
        businessHours: updated.businessHours,
        pickupAddress: updated.privatePickupAddress,
        pickupInstructions: updated.privatePickupInstructions,
        acceptingOrders: updated.acceptingOrders,
      })
      await refreshPublicInfo()
      showToast({
        variant: 'success',
        title: 'Settings saved',
        description: 'Business settings updated in MySQL.',
      })
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save settings.'
      setError(msg)
      showToast({ variant: 'error', title: 'Save failed', description: msg })
    } finally {
      setSaving(false)
    }
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    void persist()
  }

  if (loading) {
    return <LoadingState label="Loading business settings..." />
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[#6575E8] uppercase">
          Configuration
        </p>
        <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#20243A]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#68708A]">
          Manage pricing, business hours, private pickup instructions, and order availability.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#F5C6CE] bg-[#FCECEF] p-4 text-sm text-[#A62C37]">
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <Card
        padding="md"
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h2 className="text-base font-bold text-[#20243A]">Accepting New Orders</h2>
          <p className="mt-0.5 text-sm text-[#68708A]">
            Pause new customer orders temporarily when the printer is offline or out of paper.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={acceptingOrders}
          disabled={saving}
          onClick={() => void persist(!acceptingOrders)}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
            acceptingOrders ? 'bg-[#6575E8]' : 'bg-[#C8CEEA]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              acceptingOrders ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </Card>

      <form onSubmit={handleSave} className="space-y-6">
        <Card padding="md">
          <h2 className="text-base font-bold text-[#20243A]">Pricing Rate Card</h2>
          <p className="mt-0.5 text-xs text-[#68708A]">
            Updates apply to new orders. Existing orders keep their saved price snapshot.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Input
              label="B&W (₹ per side)"
              type="number"
              min={1}
              step="0.5"
              value={bwRatePerSide}
              onChange={(e) => setBwRatePerSide(Number(e.target.value))}
            />
            <Input
              label="Colour (₹ per side)"
              type="number"
              min={1}
              step="0.5"
              value={colorRatePerSide}
              onChange={(e) => setColorRatePerSide(Number(e.target.value))}
            />
            <Input
              label="Minimum Order (₹)"
              type="number"
              min={0}
              step="1"
              value={minimumOrderAmount}
              onChange={(e) => setMinimumOrderAmount(Number(e.target.value))}
            />
          </div>
        </Card>

        <Card padding="md" className="space-y-4">
          <h2 className="text-base font-bold text-[#20243A]">Business &amp; Pickup Settings</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Public pickup area (visible to everyone)"
              value={publicPickupArea}
              onChange={(e) => setPublicPickupArea(e.target.value)}
            />
            <Input
              label="Business hours"
              value={businessHours}
              onChange={(e) => setBusinessHours(e.target.value)}
            />
          </div>
          <Input
            label="Private pickup address (revealed only after confirmed payment)"
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
          />
          <div>
            <label
              htmlFor="pickup-instructions"
              className="mb-1.5 block text-[13px] font-semibold text-[#20243A]"
            >
              Private pickup instructions
            </label>
            <textarea
              id="pickup-instructions"
              rows={3}
              value={pickupInstructions}
              onChange={(e) => setPickupInstructions(e.target.value)}
              className="w-full rounded-xl border border-[#DCE0EE] bg-white p-3.5 text-sm text-[#20243A] focus:border-[#6575E8] focus:outline-none focus:ring-3 focus:ring-[#6575E8]/12"
            />
          </div>
          <div className="grid gap-4 border-t border-[#ECEFF8] pt-4 sm:grid-cols-2">
            <Input
              label="Support phone"
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
            />
            <Input
              label="WhatsApp number"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
            />
          </div>
          {operator && (
            <p className="text-xs text-[#68708A]">
              Signed in as <strong>{operator.fullName}</strong> ({operator.mobile})
              {loaded?.updatedAt ? ` · Last updated ${new Date(loaded.updatedAt).toLocaleString()}` : ''}
            </p>
          )}
          <div className="pt-2">
            <Button type="submit" loading={saving}>
              Save Settings
            </Button>
          </div>
        </Card>
      </form>
    </div>
  )
}
