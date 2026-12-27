import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import type { ThemeMode } from '../../lib/theme'

const OPTIONS: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: 'light', label: 'Light', icon: Sun },
  { mode: 'dark', label: 'Dark', icon: Moon },
  { mode: 'system', label: 'System', icon: Monitor },
]

export function ThemeToggle() {
  const { mode, setMode } = useTheme()

  return (
    <div
      className="theme-toggle inline-flex items-center gap-0.5 rounded-full p-1"
      role="group"
      aria-label="Theme mode"
    >
      {OPTIONS.map(({ mode: optMode, label, icon: Icon }) => {
        const active = mode === optMode
        return (
          <button
            key={optMode}
            type="button"
            onClick={() => setMode(optMode)}
            title={`${label} theme`}
            aria-label={`${label} theme`}
            aria-pressed={active}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
              active
                ? 'bg-[#6575E8] text-white shadow-xs'
                : 'text-[#68708A] hover:text-[#20243A]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
