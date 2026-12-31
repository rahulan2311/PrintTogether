import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadServices, type ServiceItem } from '../../lib/servicesCatalog'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Layers,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { FAQ_ITEMS } from '../../data/mockData'
import { BW_RATE_PER_SIDE, COLOR_RATE_PER_SIDE, MINIMUM_ORDER_AMOUNT } from '../../lib/pricing'
import { useAppState } from '../../context/AppStateContext'

export function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [services, setServices] = useState<ServiceItem[]>(loadServices)
  const { settings } = useAppState()

  useEffect(() => {
    const sync = () => setServices(loadServices())
    window.addEventListener('pt-services-updated', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('pt-services-updated', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const visibleServices = services.filter((s) => s.enabled)

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/70">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-24 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#20243A] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              Send your PDFs online. Pick them up warm and ready.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5B627B] sm:text-lg">
              No waiting in line or fighting with USB drives. Upload from your phone in seconds, see your exact price upfront, and collect your neat, ready-to-go prints from our home desk in Tambaram West.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
              <Link to="/upload" className="col-span-2 sm:col-span-1">
                <Button
                  size="lg"
                  fullWidth
                  leftIcon={<Upload className="h-4.5 w-4.5" />}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Upload &amp; Print
                </Button>
              </Link>
              <a href="#services">
                <Button variant="outline" size="lg" fullWidth>
                  Services
                </Button>
              </a>
              <a href="#pricing">
                <Button variant="outline" size="lg" fullWidth>
                  Pricing
                </Button>
              </a>
              <a href="#how-it-works" className="col-span-2 sm:col-span-1">
                <Button variant="ghost" size="lg" fullWidth>
                  How It Works
                </Button>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-[#5B627B]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#6575E8]" aria-hidden="true" />
                PDF-accurate formatting
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#6575E8]" aria-hidden="true" />
                Home pickup only · Tambaram West
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#6575E8]" aria-hidden="true" />
                No time-slot booking required
              </span>
            </div>
          </div>

          {/* Commercial product visual mockup */}
          <div className="lg:col-span-5">
            <div className="glass-strong glass-hover relative rounded-3xl p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-[#ECEFF8] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECEEFE] text-[#6575E8]">
                    <Printer className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#20243A]">Sample Print Order</p>
                    <p className="text-[11px] text-[#68708A]">Order-level preferences</p>
                  </div>
                </div>
                <Badge variant="green" dot>Ready</Badge>
              </div>

              <div className="mt-4 space-y-2.5">
                {[
                  { name: 'Semester_Notes_Unit4.pdf', meta: '12 pages · 1.8 MB' },
                  { name: 'Assignment_Cover.pdf', meta: '2 pages · 410 KB' },
                ].map((doc) => (
                  <div
                    key={doc.name}
                    className="flex items-center justify-between rounded-xl border border-[#E6E9F4] bg-[#F4F5FA] px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-[#6575E8]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#20243A]">{doc.name}</p>
                        <p className="text-[11px] text-[#68708A]">{doc.meta}</p>
                      </div>
                    </div>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6575E8]" aria-hidden="true" />
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#ECEEFE] px-2 py-2.5">
                  <p className="text-[10px] font-semibold text-[#5C67BD] uppercase">Mode</p>
                  <p className="mt-0.5 text-xs font-bold text-[#6575E8]">B&amp;W</p>
                </div>
                <div className="rounded-xl bg-[#ECEEFE] px-2 py-2.5">
                  <p className="text-[10px] font-semibold text-[#5C67BD] uppercase">Sides</p>
                  <p className="mt-0.5 text-xs font-bold text-[#6575E8]">Double</p>
                </div>
                <div className="rounded-xl bg-[#ECEEFE] px-2 py-2.5">
                  <p className="text-[10px] font-semibold text-[#5C67BD] uppercase">Sheets</p>
                  <p className="mt-0.5 text-xs font-bold text-[#6575E8]">7</p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-dashed border-[#DCE0EE] pt-4">
                <div>
                  <p className="text-[11px] text-[#68708A]">14 printed sides × ₹3</p>
                  <p className="text-xs font-medium text-[#20243A]">Home pickup · Tambaram West</p>
                </div>
                <p className="font-display text-2xl font-extrabold text-[#6575E8] tabular-nums">₹42</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Provided */}
      <section id="services" className="scroll-mt-24 border-b border-white/70 bg-white/45 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.14em] text-[#6575E8] uppercase">Our Services</p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#20243A] sm:text-4xl">
              What we print for you.
            </h2>
            <p className="mt-2.5 text-sm text-[#68708A] sm:text-base">
              Pick a service below to jump straight into uploading your PDFs.
            </p>
          </div>
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleServices.map((svc) => (
              <Card key={svc.id} padding="md" interactive className="flex flex-col justify-between bg-white">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECEEFE] text-[#6575E8]">
                      {svc.mode === 'color' ? (
                        <Sparkles className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Printer className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <Badge variant={svc.mode === 'color' ? 'blue' : 'sage'}>{svc.priceLabel}</Badge>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#20243A]">{svc.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#68708A]">{svc.description}</p>
                </div>
                <Link
                  to={svc.mode ? `/upload?mode=${svc.mode}` : '/upload'}
                  className="mt-5 block"
                >
                  <Button
                    variant={svc.mode === 'color' ? 'primary' : 'outline'}
                    size="sm"
                    fullWidth
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Use {svc.name}
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Pricing */}
      <section id="pricing" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-[0.14em] text-[#6575E8] uppercase">Simple Pricing</p>
          <h2 className="font-display mt-2 text-3xl font-bold text-[#20243A] sm:text-4xl">
            Pay only for the sides you print.
          </h2>
          <p className="mt-3 text-sm text-[#68708A] sm:text-base">
            No hidden handling fees. Minimum order total is ₹{MINIMUM_ORDER_AMOUNT}. Double-sided printing halves paper sheets while billing per printed side.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Card padding="lg" interactive className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F0F2FA] text-[#20243A]">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant="sage">Most Popular</Badge>
              </div>
              <h3 className="mt-5 text-xl font-bold text-[#20243A]">Black &amp; White</h3>
              <p className="mt-1.5 text-sm text-[#68708A]">
                Sharp, high-contrast prints ideal for lecture notes, assignments, forms, and legal drafts.
              </p>
              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-extrabold text-[#20243A] tabular-nums">
                  ₹{BW_RATE_PER_SIDE}
                </span>
                <span className="text-sm font-medium text-[#68708A]">per printed side</span>
              </div>
              <ul className="mt-6 space-y-2.5 text-sm text-[#4F5670]">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#6575E8]" /> Single or double-sided</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#6575E8]" /> All pages or custom page range</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#6575E8]" /> Multiple PDFs in one order</li>
              </ul>
            </div>
            <Link to="/upload?mode=bw" className="mt-7 block">
              <Button variant="outline" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                Print Black &amp; White
              </Button>
            </Link>
          </Card>

          <Card padding="lg" interactive className="card-colour-accent flex flex-col justify-between text-white">
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-white">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-semibold text-white">
                  Vibrant Output
                </span>
              </div>
              <h3 className="mt-5 text-xl font-bold text-white">Colour Printing</h3>
              <p className="mt-1.5 text-sm text-white/90">
                Clean, rich colour output for presentations, project covers, charts, and design portfolios.
              </p>
              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-extrabold text-white tabular-nums">
                  ₹{COLOR_RATE_PER_SIDE}
                </span>
                <span className="text-sm font-medium text-white/85">per printed side</span>
              </div>
              <ul className="mt-6 space-y-2.5 text-sm text-white/95">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-white" /> Crisp diagrams &amp; cover pages</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-white" /> Single or double-sided</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-white" /> Minimum order ₹{MINIMUM_ORDER_AMOUNT}</li>
              </ul>
            </div>
            <Link to="/upload?mode=color" className="mt-7 block">
              <Button
                fullWidth
                className="!bg-white !text-[#3D4BB8] hover:!bg-[#ECEEFE] focus-visible:!ring-white/80 font-bold"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Print in Colour
              </Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* 3-Step Ordering */}
      <section id="how-it-works" className="scroll-mt-24 border-y border-white/70 bg-white/45 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-bold tracking-[0.14em] text-[#6575E8] uppercase">How It Works</p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#20243A]">
              Three calm steps from PDF to pickup.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                num: '01',
                icon: Upload,
                title: 'Upload PDFs & Set Preferences',
                desc: 'Add multiple PDFs together and choose one common setting (colour mode, pages, copies, and sides) for the whole order.',
              },
              {
                num: '02',
                icon: Layers,
                title: 'Review & Pay Online',
                desc: 'See printed sides, estimated paper sheets, and total upfront before paying via UPI, Card, or Net Banking.',
              },
              {
                num: '03',
                icon: MapPin,
                title: 'Collect in Tambaram West',
                desc: 'Exact pickup address unlocks once payment is confirmed. Collect anytime between 6 AM and midnight when Ready.',
              },
            ].map((step) => {
              const Icon = step.icon
              return (
                <div
                  key={step.num}
                  className="rounded-2xl border border-[#E6E9F4] bg-[#F4F5FA] p-6 transition-colors hover:border-[#A9A0F5]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#6575E8] border border-[#E6E9F4] glass">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-[#A9A0F5]">{step.num}</span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-[#20243A]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#68708A]">{step.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Operating Hours & Privacy-First Pickup */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <Card padding="lg" className="flex flex-col justify-between">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECEEFE] text-[#6575E8]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="font-display mt-4 text-xl font-bold text-[#20243A]">Operating Hours</h2>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#6575E8]">
                6:00 AM – 12:00 Midnight
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#68708A]">
                Open every day including weekends — built for early-morning submissions and late-night exam prep without rushing to commercial shops.
              </p>
            </div>
          </Card>

          <Card padding="lg" className="flex flex-col justify-between">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECEEFE] text-[#6575E8]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="font-display mt-4 text-xl font-bold text-[#20243A]">Home Pickup Point</h2>
              <p className="mt-2 text-lg font-bold text-[#20243A]">
                {settings.publicPickupArea}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#68708A]">
                For residential privacy, the exact pickup address and gate instructions are revealed only to customers with a confirmed paid order. No delivery or time slots required.
              </p>
            </div>
          </Card>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-white/70 bg-white/45 backdrop-blur-sm">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.14em] text-[#6575E8] uppercase">FAQ</p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#20243A]">
              Common questions
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border transition-colors ${
                    isOpen ? 'border-[#C9CEF8] bg-[#F4F5FA]' : 'border-[#E6E9F4] bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#20243A] cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4.5 w-4.5 shrink-0 text-[#68708A] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#6575E8]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm leading-relaxed text-[#5B627B]">{item.a}</div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Support CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#6575E8] to-[#988EF2] px-6 py-10 text-white shadow-[0_20px_48px_-18px_rgba(101,117,232,0.55)] sm:px-10 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Ready to print your documents?</h2>
            <p className="mt-1.5 max-w-lg text-sm text-[#E4E7FA]">
              Start an order in under a minute, or reach our family desk for any questions about your prints.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/upload">
              <Button className="!bg-white !text-[#4452C9] hover:!bg-[#ECEEFE]" size="lg" leftIcon={<Upload className="h-4 w-4" />}>
                Upload &amp; Print
              </Button>
            </Link>
            <a href={`tel:${settings.supportPhone.replace(/\s+/g, '')}`}>
              <Button variant="outline" size="lg" className="!border-white/25 !bg-transparent !text-white hover:!bg-white/10" leftIcon={<Phone className="h-4 w-4" />}>
                Call Support
              </Button>
            </a>
            <Link to="/support">
              <Button variant="outline" size="lg" className="!border-white/25 !bg-transparent !text-white hover:!bg-white/10" leftIcon={<MessageCircle className="h-4 w-4" />}>
                WhatsApp
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
