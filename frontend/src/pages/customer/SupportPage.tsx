import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FAQ_ITEMS } from '../../data/mockData'
import { useAppState } from '../../context/AppStateContext'

export function SupportPage() {
  const { settings } = useAppState()
  const whatsappDigits = settings.whatsappNumber.replace(/\D/g, '')
  const telDigits = settings.supportPhone.replace(/[^\d+]/g, '')

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <p className="text-xs font-bold tracking-[0.14em] text-[#6575E8] uppercase">Support</p>
      <h1 className="font-display mt-1.5 text-3xl font-extrabold tracking-tight text-[#20243A]">
        Support &amp; Pickup Information
      </h1>
      <p className="mt-1.5 text-sm text-[#68708A]">
        Questions about your prints, custom page range, or refund status? Reach our family desk directly.
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Card padding="lg" className="space-y-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECEEFE] text-[#6575E8]">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="text-base font-bold text-[#20243A]">Phone &amp; WhatsApp</h2>
          <p className="text-sm text-[#68708A]">
            Call:{' '}
            <a href={`tel:${telDigits}`} className="font-semibold text-[#20243A] hover:text-[#6575E8]">
              {settings.supportPhone}
            </a>
          </p>
          <a
            href={`https://wa.me/${whatsappDigits}`}
            target="_blank"
            rel="noreferrer"
            className="inline-block"
          >
            <Button leftIcon={<MessageCircle className="h-4 w-4" />}>
              Chat on WhatsApp
            </Button>
          </a>
        </Card>

        <Card padding="lg" className="space-y-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECEEFE] text-[#6575E8]">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="text-base font-bold text-[#20243A]">Hours &amp; Pickup</h2>
          <p className="text-sm font-bold text-[#20243A]">{settings.businessHours}</p>
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-[#68708A]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6575E8]" aria-hidden="true" />
            <span>
              {settings.publicPickupArea} Exact address is revealed only after confirmed payment.
            </span>
          </p>
        </Card>
      </div>

      <h2 className="font-display mt-12 text-2xl font-bold text-[#20243A]">Frequently Asked Questions</h2>
      <div className="mt-5 space-y-3">
        {FAQ_ITEMS.map((item) => (
          <Card key={item.q} padding="md">
            <h3 className="text-sm font-bold text-[#20243A]">{item.q}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#68708A]">{item.a}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}
