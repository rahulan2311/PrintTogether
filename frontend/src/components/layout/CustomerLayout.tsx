import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Bell, Home, Menu, X, Upload, User, LogOut, MapPin, Clock, PackageCheck, ClipboardList, HelpCircle } from 'lucide-react'
import { Logo } from '../ui/Logo'
import { Button } from '../ui/Button'
import { useAppState } from '../../context/AppStateContext'
import { ordersApi, type OrderSummaryResponseDto } from '../../lib/api'

const navLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/upload', label: 'Upload & Print' },
  { to: '/dashboard', label: 'My Orders' },
  { to: '/support', label: 'Support' },
]

export function CustomerLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [readyOrders, setReadyOrders] = useState<OrderSummaryResponseDto[]>([])
  const notifiedCodesRef = useRef<Set<string>>(new Set())
  const { customer, logoutCustomer, settings, showToast } = useAppState()
  const navigate = useNavigate()

  useEffect(() => {
    if (!customer) {
      setReadyOrders([])
      notifiedCodesRef.current.clear()
      return
    }
    let cancelled = false
    const checkReadyOrders = async () => {
      try {
        const list = await ordersApi.list()
        if (cancelled) return
        const ready = list.filter((o) => o.orderStatus === 'READY_FOR_PICKUP')
        setReadyOrders(ready)
        for (const o of ready) {
          if (!notifiedCodesRef.current.has(o.orderCode)) {
            notifiedCodesRef.current.add(o.orderCode)
            showToast({
              variant: 'success',
              title: 'Order Ready for Pickup!',
              description: `${o.orderCode} is printed and ready. Collect anytime during ${settings.businessHours}.`,
            })
          }
        }
      } catch {
        // Ignore transient polling failures
      }
    }
    void checkReadyOrders()
    const interval = window.setInterval(() => {
      void checkReadyOrders()
    }, 15000)
    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [customer, settings.businessHours, showToast])

  const handleLogout = async () => {
    await logoutCustomer()
    setMobileOpen(false)
    showToast({ variant: 'info', title: 'Signed out', description: 'You have been logged out.' })
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col text-[#20243A]">
      <header className="glass-nav sticky top-0 z-30">
        <div className="mx-auto flex h-[74px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
            <Logo />
          </Link>

          <nav
            className="hidden items-center gap-1 rounded-full border border-white/80 bg-white/60 p-1.5 shadow-xs md:flex"
            aria-label="Main navigation"
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-[#6575E8] text-white shadow-[0_4px_12px_-4px_rgba(101,117,232,0.65)]'
                      : 'text-[#4F5670] hover:text-[#20243A]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {customer ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label="Order notifications"
                    className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/80 bg-white/80 text-[#20243A] hover:bg-white cursor-pointer"
                  >
                    <Bell className="h-4.5 w-4.5" aria-hidden="true" />
                    {readyOrders.length > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6575E8] px-1 text-[10px] font-bold text-white">
                        {readyOrders.length}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="glass-strong absolute right-0 mt-2 w-72 rounded-2xl p-3 shadow-xl">
                      <div className="flex items-center justify-between border-b border-[#ECEFF8] pb-2">
                        <span className="text-xs font-bold text-[#20243A]">Notifications</span>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] font-semibold text-[#68708A] hover:text-[#20243A] cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                      {readyOrders.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#68708A]">
                          No orders ready for pickup yet.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {readyOrders.map((o) => (
                            <li key={o.orderCode}>
                              <Link
                                to={`/orders/${o.orderCode}`}
                                onClick={() => setNotifOpen(false)}
                                className="flex items-start gap-2.5 rounded-xl bg-[#ECEEFE] p-2.5 text-left hover:bg-[#E0E4FC]"
                              >
                                <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4452C9]" aria-hidden="true" />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#20243A]">
                                    {o.orderCode} is Ready!
                                  </p>
                                  <p className="text-[11px] text-[#4F5670]">
                                    Tap to view pickup address &amp; timeline.
                                  </p>
                                </div>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/80 bg-white/80 px-3.5 py-2 text-sm font-semibold text-[#20243A] transition-colors hover:bg-white"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#6575E8] to-[#A9A0F5] text-white">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="max-w-[130px] truncate">{customer.name}</span>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout} leftIcon={<LogOut className="h-4 w-4" />}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/upload">
                  <Button size="sm" leftIcon={<Upload className="h-4 w-4" />}>
                    Upload &amp; Print
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/80 bg-white/80 text-[#20243A] hover:bg-white md:hidden cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="glass-strong border-t border-white/70 px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-4 py-3 text-[15px] font-semibold ${
                      isActive ? 'bg-[#ECEEFE] text-[#4452C9]' : 'text-[#4F5670] hover:bg-white/70'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              {customer && (
                <NavLink
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-4 py-3 text-[15px] font-semibold text-[#4F5670] hover:bg-white/70"
                >
                  Profile ({customer.name})
                </NavLink>
              )}
            </nav>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E6E9F4] pt-4">
              {customer ? (
                <Button variant="outline" fullWidth onClick={handleLogout} leftIcon={<LogOut className="h-4 w-4" />}>
                  Logout
                </Button>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" fullWidth>
                      Login with Mobile OTP
                    </Button>
                  </Link>
                  <Link to="/upload" onClick={() => setMobileOpen(false)}>
                    <Button fullWidth leftIcon={<Upload className="h-4 w-4" />}>
                      Upload &amp; Print
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-auto border-t border-white/80 bg-white/60 pb-20 backdrop-blur-lg md:pb-0">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Logo />
            <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-[#68708A]">
              Simple, family-operated neighbourhood printing. Upload PDFs online, pay seamlessly, and pick up locally.
            </p>
            <div className="mt-4 flex flex-col gap-2 text-sm font-medium text-[#4F5670]">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#6575E8]" aria-hidden="true" />
                {settings.publicPickupArea}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#6575E8]" aria-hidden="true" />
                {settings.businessHours}
              </span>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold tracking-wider text-[#20243A] uppercase">Customer</h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#68708A]">
              <li><Link to="/upload" className="hover:text-[#6575E8] transition-colors">Upload &amp; Print</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#6575E8] transition-colors">My Orders</Link></li>
              <li><Link to="/login" className="hover:text-[#6575E8] transition-colors">Mobile OTP Login</Link></li>
              <li><Link to="/support" className="hover:text-[#6575E8] transition-colors">Support &amp; FAQ</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-xs font-bold tracking-wider text-[#20243A] uppercase">Contact &amp; Portal</h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#68708A]">
              <li>Phone: <span className="font-semibold text-[#20243A]">{settings.supportPhone}</span></li>
              <li>WhatsApp: <a href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="font-semibold text-[#20243A] hover:text-[#6575E8]">{settings.whatsappNumber}</a></li>
              <li className="pt-1">
                <Link
                  to="/operator/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/80 bg-[#ECEEFE] px-3.5 py-2 text-xs font-semibold text-[#4452C9] hover:bg-[#E0E4FC]"
                >
                  Operator Console &rarr;
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#E6E9F4] bg-white/50">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-[#68708A] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>&copy; {new Date().getFullYear()} PrintTogether. Family-operated in Tambaram West.</span>
            <span>Home pickup only · Tambaram West · Operating 6:00 AM – 12:00 midnight.</span>
          </div>
        </div>
      </footer>

      {/* Mobile bottom navigation bar (matches Operator Console) */}
      <nav
        aria-label="Mobile customer navigation"
        className="glass-strong fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t border-[#E6E9F4] px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        {[
          { to: '/', label: 'Home', icon: Home, end: true },
          { to: '/upload', label: 'Upload', icon: Upload },
          { to: '/dashboard', label: 'Orders', icon: ClipboardList },
          { to: '/support', label: 'Support', icon: HelpCircle },
          { to: customer ? '/profile' : '/login', label: customer ? 'Profile' : 'Login', icon: User },
        ].map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-[#6575E8]' : 'text-[#68708A]'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
              {item.to === '/dashboard' && readyOrders.length > 0 && (
                <span className="absolute top-1 right-[22%] flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6575E8] px-1 text-[9px] font-bold text-white">
                  {readyOrders.length}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
