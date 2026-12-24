import {
  BarChart3,
  Bot,
  BrainCircuit,
  Cloud,
  LayoutTemplate,
  Monitor,
  Server,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from 'lucide-react'

export type AccentKey = 'rose' | 'teal' | 'orange' | 'slate' | 'sky' | 'lime'

export const PATH_ACCENTS: Record<
  AccentKey,
  { tile: string; circle: string; chip: string; heading: string }
> = {
  rose: {
    tile: 'bg-rose-50',
    circle: 'bg-rose-800',
    chip: 'bg-rose-100 text-rose-800',
    heading: 'text-rose-900',
  },
  teal: {
    tile: 'bg-teal-50',
    circle: 'bg-teal-600',
    chip: 'bg-teal-100 text-teal-800',
    heading: 'text-teal-900',
  },
  orange: {
    tile: 'bg-orange-50',
    circle: 'bg-orange-500',
    chip: 'bg-orange-100 text-orange-800',
    heading: 'text-orange-900',
  },
  slate: {
    tile: 'bg-slate-100',
    circle: 'bg-slate-700',
    chip: 'bg-slate-200 text-slate-800',
    heading: 'text-slate-900',
  },
  sky: {
    tile: 'bg-sky-50',
    circle: 'bg-sky-700',
    chip: 'bg-sky-100 text-sky-800',
    heading: 'text-sky-900',
  },
  lime: {
    tile: 'bg-lime-50',
    circle: 'bg-lime-600',
    chip: 'bg-lime-100 text-lime-900',
    heading: 'text-lime-900',
  },
}

export function pathAccent(accent: string) {
  return PATH_ACCENTS[accent as AccentKey] ?? PATH_ACCENTS.teal
}

const PATH_ICONS: Record<string, LucideIcon> = {
  'monitor-cog': Monitor,
  'shield-lock': ShieldCheck,
  chart: BarChart3,
  terminal: Terminal,
  cloud: Cloud,
  bot: Bot,
  server: Server,
  layout: LayoutTemplate,
  brain: BrainCircuit,
}

export function PathIcon({
  icon,
  accent,
  size = 'md',
}: {
  icon: string
  accent: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const Icon = PATH_ICONS[icon] ?? Monitor
  const circle =
    size === 'lg'
      ? 'h-28 w-28 md:h-32 md:w-32'
      : size === 'sm'
        ? 'h-12 w-12'
        : 'h-16 w-16'
  const glyph = size === 'lg' ? 44 : size === 'sm' ? 22 : 28

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${circle} ${pathAccent(accent).circle}`}
    >
      <Icon size={glyph} strokeWidth={1.6} className="text-white" aria-hidden="true" />
    </span>
  )
}

export function formatMinutes(minutes: number | null | undefined) {
  if (!minutes || minutes <= 0) return 'Self-paced'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.round((minutes / 60) * 10) / 10
  return `${hours} hrs`
}
