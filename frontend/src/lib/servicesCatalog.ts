export interface ServiceItem {
  id: string
  name: string
  description: string
  priceLabel: string
  mode?: 'bw' | 'color'
  enabled: boolean
  isDefault?: boolean
}

const STORAGE_KEY = 'printtogether-services-v1'

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'bw-print',
    name: 'Black & White Printing',
    description: 'Sharp, high-contrast prints ideal for lecture notes, assignments, forms, and drafts.',
    priceLabel: '₹3 / side',
    mode: 'bw',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'color-print',
    name: 'Colour Printing',
    description: 'Clean, rich colour output for presentations, project covers, charts, and portfolios.',
    priceLabel: '₹10 / side',
    mode: 'color',
    enabled: true,
    isDefault: true,
  },
]

export function loadServices(): ServiceItem[] {
  if (typeof window === 'undefined') return DEFAULT_SERVICES
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SERVICES
    const parsed = JSON.parse(raw) as ServiceItem[]
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_SERVICES
    return parsed
  } catch {
    return DEFAULT_SERVICES
  }
}

export function saveServices(services: ServiceItem[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(services))
    window.dispatchEvent(new CustomEvent('pt-services-updated'))
  } catch {
    // Ignore storage quota errors
  }
}
