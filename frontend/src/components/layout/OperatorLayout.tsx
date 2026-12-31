import { useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  ClipboardList,
  CreditCard,
  ExternalLink,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { Logo } from '../ui/Logo'
import { Badge } from '../ui/Badge'
import { LoadingState } from '../ui/LoadingState'
import { useAppState } from '../../context/AppStateContext'

const sidebarLinks = [
  { to: '/operator/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/operator/queue', label: 'Process Timeline', icon: GitBranch },
  { to: '/operator/orders', label: 'Orders', icon: ClipboardList },
  { to: '/operator/payments', label: 'Payments & History', icon: CreditCard },
  { to: '/operator/customers', label: 'Customers', icon: Users },
  { to: '/operator/reports', label: 'Reports', icon: BarChart3 },
  { to: '/operator/settings', label: 'Settings', icon: Settings },
]

export function OperatorLayout() {
  const { operator, operatorAuthenticated, authChecked, logoutOperator, settings, showToast } =
    useAppState()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const navigate = useNavigate()

  if (!authChecked) {
    return (
      <div className="ambient-bg flex min-h-screen items-center justify-center p-6">
        <LoadingState label="Checking operator session..." />
      </div>
    )
  }

  if (!operatorAuthenticated) {
    return <Navigate to="/operator/login" replace />
  }

  const handleLogout = async () => {
    await logoutOperator()
    showToast({
      variant: 'info',
      title: 'Operator signed out',
      description: 'Your server session has been invalidated.',
    })
    navigate('/operator/login')
  }

  const SidebarContent = (
    <div className="glass-strong flex h-full flex-col rounded-none border-r border-white/80">
      <div className="flex h-[74px] items-center justify-between border-b border-[#ECEFF8] px-5">
        <Link to="/operator/dashboard" onClick={() => setSidebarOpen(false)}>
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-xl p-1.5 text-[#68708A] hover:bg-[#F4F5FA] hover:text-[#20243A] lg:hidden cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-5 pt-6 pb-2">
        <p className="text-[11px] font-bold tracking-[0.12em] text-[#858BA0] uppercase">
          Operator Menu
        </p>
      </div>

      <nav className="flex-1 space-y-1.5 px-3" aria-label="Operator navigation">
        {sidebarLinks.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3.5 rounded-2xl px-4 py-3 text-[15px] font-semibold transition-all ${
                  isActive
                    ? 'bg-[#6575E8] text-white shadow-[0_6px_18px_-6px_rgba(101,117,232,0.55)]'
                    : 'text-[#4F5670] hover:bg-white/80 hover:text-[#20243A]'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="space-y-1.5 border-t border-[#ECEFF8] p-4">
        <Link
          to="/"
          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#4F5670] hover:bg-white/80 hover:text-[#20243A]"
        >
          <span>Customer Site</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#C63641] hover:bg-[#FCECEF] cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen text-[#20243A]">
      <aside className="hidden w-72 shrink-0 lg:block lg:sticky lg:top-0 lg:h-screen">
        {SidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#20243A]/35 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 shadow-2xl">{SidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-nav sticky top-0 z-20 flex h-[62px] items-center justify-between gap-2 px-3.5 sm:h-[74px] sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/80 text-[#20243A] hover:bg-white lg:hidden cursor-pointer"
              aria-label="Open operator menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <span className="font-display truncate text-[15px] font-bold text-[#20243A] sm:text-base">
                Operator
              </span>
              <span className="hidden font-display text-base font-bold text-[#20243A] sm:inline">
                Console
              </span>
              <Badge variant={settings.acceptingOrders ? 'blue' : 'amber'} dot>
                {settings.acceptingOrders ? 'Open' : 'Paused'}
              </Badge>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-semibold text-[#68708A] sm:inline-flex">
              Live Session
            </span>
            <span className="hidden max-w-[160px] truncate text-sm font-semibold text-[#20243A] sm:inline">
              {operator?.fullName ?? settings.operatorName}
            </span>
          </div>
        </header>

        <main className="flex-1 p-3.5 pb-24 sm:p-6 lg:p-8 lg:pb-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>

        {/* Mobile bottom navigation bar */}
        <nav
          aria-label="Mobile operator navigation"
          className="glass-strong fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t border-[#E6E9F4] px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          {[
            { to: '/operator/dashboard', label: 'Home', icon: LayoutDashboard },
            { to: '/operator/queue', label: 'Timeline', icon: GitBranch },
            { to: '/operator/orders', label: 'Orders', icon: ClipboardList },
            { to: '/operator/payments', label: 'Payments', icon: CreditCard },
          ].map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-colors ${
                    isActive ? 'text-[#6575E8]' : 'text-[#68708A]'
                  }`
                }
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold text-[#68708A] cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            <span>More</span>
          </button>
        </nav>
      </div>
    </div>
  )
}
