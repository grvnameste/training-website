'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  Loader2,
} from 'lucide-react'
import { formatMinutes, PathIcon, pathAccent } from '../_components/path-visuals'
import { PathCourseRow, type PathCourseRowData } from '../_components/path-course-row'
import { SwitchPathDialog } from '../_components/switch-path-dialog'

type PathDetail = {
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
}

type Payload = {
  path: PathDetail
  courses: PathCourseRowData[]
  isSelected: boolean
  activePath: { id: string; slug: string; title: string } | null
  completedCourseCount: number
}

export default function CareerPathDetailPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [data, setData] = useState<Payload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selecting, setSelecting] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/me/career-paths/${slug}`, { cache: 'no-store' })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || 'Career pathway not found')
      setData(payload as Payload)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Career pathway not found')
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    void load()
  }, [load])

  const selectPath = async () => {
    if (!data) return
    setSelecting(true)
    try {
      const res = await fetch('/api/me/career-paths/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: data.path.slug }),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || 'Could not select pathway')
      toast.success(`You are now on ${data.path.title}`)
      setDialogOpen(false)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not select pathway')
    } finally {
      setSelecting(false)
    }
  }

  const handleSelect = () => {
    if (!data) return
    if (data.activePath && !data.isSelected) {
      setDialogOpen(true)
      return
    }
    void selectPath()
  }

  const handleEnroll = async (courseId: string) => {
    if (!data) return
    setEnrollingCourseId(courseId)
    try {
      const res = await fetch('/api/me/career-paths/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pathSlug: data.path.slug, courseId }),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || 'Could not enroll in this course')

      toast.success('Enrolled in course')
      if (payload.firstLessonId) {
        router.push(`/student/courses/${courseId}/play/${payload.firstLessonId}`)
        return
      }
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not enroll in this course')
    } finally {
      setEnrollingCourseId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <p className="text-sm text-slate-500">{error || 'Career pathway not found'}</p>
        <Link href="/student/career-paths">
          <Button variant="outline" className="mt-4 rounded-md">
            Back to career pathways
          </Button>
        </Link>
      </div>
    )
  }

  const { path, courses } = data
  const accent = pathAccent(path.accent)
  const summaryParagraphs = (path.summary ?? '')
    .split('\n\n')
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)

  return (
    <div className="space-y-7">
      <Link
        href="/student/career-paths"
        className="inline-flex items-center gap-2 rounded-full border border-slate-800 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-900 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> All career pathways
      </Link>

      <section className={`overflow-hidden rounded-2xl border border-slate-200 ${accent.tile}`}>
        <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:p-10">
          <PathIcon icon={path.icon} accent={path.accent} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className={`text-3xl font-bold tracking-tight md:text-4xl ${accent.heading}`}>
              {path.title}
            </h1>
            {path.subtitle && (
              <p className="mt-2 text-base text-slate-600">{path.subtitle}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>
                {path.courseCount} {path.courseCount === 1 ? 'course' : 'courses'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatMinutes(path.estimatedMinutes)}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{path.level}</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2">
            {data.isSelected ? (
              <span
                className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${accent.chip}`}
              >
                Current pathway
              </span>
            ) : (
              <Button
                onClick={handleSelect}
                disabled={selecting}
                className="rounded-md bg-slate-900 px-5 font-semibold text-white hover:bg-slate-800"
              >
                {selecting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                  </>
                ) : data.activePath ? (
                  'Switch to this pathway'
                ) : (
                  'Start this pathway'
                )}
              </Button>
            )}
            <p className="max-w-[240px] text-xs leading-relaxed text-slate-500">
              Courses unlock in order. Switching pathways keeps your progress and
              enrollments.
            </p>
          </div>
        </div>

        <div className="border-t border-white/70 bg-white/60 px-6 py-4 md:px-10">
          <Collapsible>
            <CollapsibleTrigger className="flex items-center gap-2 text-sm font-semibold text-slate-700 transition hover:text-slate-900">
              View pathway details <ChevronDown className="h-4 w-4" />
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {path.description ||
                'This pathway combines foundational and applied courses so you can build job-ready skills step by step.'}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </section>

      <section className="rounded-2xl bg-slate-100 p-6 md:p-8">
        <h2 className="text-2xl font-bold tracking-tight text-slate-800">
          What will this training prepare me for?
        </h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 md:text-base">
          {summaryParagraphs.length > 0 ? (
            summaryParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
          ) : (
            <p>
              Work through the courses in order to build a strong foundation and
              progress towards the skills this pathway is designed for.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="path-courses-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="path-courses-heading"
              className="text-2xl font-bold tracking-tight text-slate-900"
            >
              Courses in this pathway
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Complete each course in order to unlock the next.
            </p>
          </div>
          <p className="text-sm font-semibold text-slate-500">
            {data.completedCourseCount} of {courses.length} complete
          </p>
        </div>

        {courses.length === 0 ? (
          <div className="flex items-start gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Courses for this pathway are being finalised. Check back soon or browse
              the full catalogue.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {courses.map((course, index) => (
              <PathCourseRow
                key={course.id}
                course={course}
                pathSlug={path.slug}
                totalCourses={courses.length}
                accent={path.accent}
                icon={path.icon}
                index={index}
                enrolling={enrollingCourseId === course.id}
                onEnroll={handleEnroll}
              />
            ))}
          </div>
        )}
      </section>

      <SwitchPathDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        currentTitle={data.activePath?.title ?? 'your current pathway'}
        nextTitle={path.title}
        onConfirm={() => void selectPath()}
        pending={selecting}
      />
    </div>
  )
}
