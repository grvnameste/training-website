'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { AlertTriangle, ArrowRight, Loader2 } from 'lucide-react'
import { formatMinutes, PathIcon, pathAccent } from './_components/path-visuals'

type PathSummary = {
  id: string
  slug: string
  title: string
  subtitle: string | null
  summary: string | null
  description: string | null
  icon: string
  accent: string
  level: string
  estimatedMinutes: number
  courseCount: number
  completedCourseCount: number
  isSelected: boolean
}

type Payload = {
  paths: PathSummary[]
  activePath: PathSummary | null
}

const DOT_COLORS = [
  'bg-rose-400',
  'bg-teal-400',
  'bg-orange-400',
  'bg-sky-400',
  'bg-slate-600',
  'bg-lime-400',
  'bg-lime-500',
  'bg-violet-400',
  'bg-rose-500',
]

function DotGrid() {
  return (
    <div
      className="grid shrink-0 grid-cols-3 gap-1.5 pt-1"
      aria-hidden="true"
    >
      {DOT_COLORS.map((color, index) => (
        <span key={`${color}-${index}`} className={`h-3.5 w-3.5 rounded-full ${color}`} />
      ))}
    </div>
  )
}

function ActivePathBanner({ path }: { path: PathSummary }) {
  const accent = pathAccent(path.accent)
  const percentage =
    path.courseCount === 0
      ? 0
      : Math.round((path.completedCourseCount / path.courseCount) * 100)

  return (
    <section
      className={'flex flex-col gap-5 rounded-2xl border border-slate-200 p-5 md:flex-row md:items-center md:justify-between md:p-6 ' + accent.tile}
      aria-label="Current career pathway"
    >
      <div className="flex min-w-0 items-center gap-4">
        <PathIcon icon={path.icon} accent={path.accent} size="sm" />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Your current pathway
          </p>
          <h2 className={'mt-0.5 truncate text-xl font-bold ' + accent.heading}>
            {path.title}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {path.completedCourseCount} of {path.courseCount} courses complete
          </p>
          <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/70">
            <div
              className={'h-full rounded-full ' + accent.circle}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>
      <Link href={`/student/career-paths/${path.slug}`} className="shrink-0">
        <Button className="rounded-md bg-slate-900 px-5 font-semibold text-white hover:bg-slate-800">
          Continue pathway <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </Link>
    </section>
  )
}

function PathCard({ path }: { path: PathSummary }) {
  const accent = pathAccent(path.accent)

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className={'flex h-48 items-center justify-center ' + accent.tile}>
        <PathIcon icon={path.icon} accent={path.accent} size="lg" />
      </div>
      <div className="flex flex-1 flex-col items-center gap-2.5 p-6 text-center">
        <h2 className="text-lg font-bold text-slate-900">{path.title}</h2>
        {path.isSelected && (
          <span
            className={'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ' + accent.chip}
          >
            Current pathway
          </span>
        )}
        {path.subtitle && (
          <p className="text-sm leading-relaxed text-slate-500">{path.subtitle}</p>
        )}
        <p className="text-xs text-slate-400">
          {path.courseCount} {path.courseCount === 1 ? 'course' : 'courses'} ·{' '}
          {formatMinutes(path.estimatedMinutes)}
        </p>

        {path.courseCount > 0 && (
          <div className="w-full max-w-[220px] pt-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={'h-full rounded-full ' + accent.circle}
                style={{ width: `${(path.completedCourseCount / path.courseCount) * 100}%` }}
              />
            </div>
          </div>
        )}

        <Link
          href={`/student/career-paths/${path.slug}`}
          className="mt-auto pt-3"
          aria-label={`Learn more about ${path.title}`}
        >
          <Button
            variant="outline"
            className="rounded-md border-slate-800 px-6 font-semibold text-slate-900 hover:bg-slate-900 hover:text-white"
          >
            Learn more
          </Button>
        </Link>
      </div>
    </article>
  )
}

export default function CareerPathsPage() {
  const [data, setData] = useState<Payload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    fetch('/api/me/career-paths', { cache: 'no-store' })
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(payload?.error || 'Could not load career pathways')
        return payload as Payload
      })
      .then((payload) => {
        if (active) setData(payload)
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Could not load career pathways'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Show empty state if no data, no paths, or empty paths array
  // Using (data?.paths || []) to safely access .length even when data?.paths is undefined
  const isEmpty = (data?.paths || []).length === 0

  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <div className="flex items-start gap-4">
          <DotGrid />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
              Career pathways
            </h1>
            <p className="mt-1 text-sm text-slate-600 md:text-base">
              Choose a career pathway &amp; upskill across a range of training courses.
            </p>
          </div>
        </div>
        <div className="h-1 w-full rounded-full bg-teal-600/80" aria-hidden="true" />
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      ) : isEmpty ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No career pathways yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Pathways will appear here once courses are grouped into a track.
          </p>
          <Link href="/student/courses">
            <Button variant="outline" className="mt-5 rounded-md">
              Browse all courses
            </Button>
          </Link>
        </div>
      ) : (
        <>
          {data!.activePath ? (
            <ActivePathBanner path={data!.activePath} />
          ) : (
            <div className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/50 p-5 text-sm text-teal-900">
              <span className="font-semibold">
                Choose your first pathway.
              </span> Pick a track below and start with its first course. You can
              switch pathways at any time without losing progress.
            </div>
          )}

          <section aria-labelledby="pathway-options-heading">
            <h2 id="pathway-options-heading" className="sr-only">
              Career pathway options
            </h2>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {data!.paths.map((path) => (
                <PathCard key={path.id} path={path} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}