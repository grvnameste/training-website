'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  GraduationCap,
  Loader2,
  Lock,
  PlayCircle,
  Sparkles,
  Users,
} from 'lucide-react'
import { useUser } from '@/hooks/useUser'

type Lesson = {
  id: string
  title: string
  summary: string | null
  duration: string | null
  isPreview: boolean
}

type Section = {
  id: string
  title: string
  lessons: Lesson[]
}

type Course = {
  id: string
  title: string
  subtitle: string | null
  description: string | null
  thumbnailUrl: string | null
  teacherId: string | null
  level: string
  estimatedMinutes: number | null
  outcomes: string[]
  prerequisites: string[]
  tags: string[]
  whatYouBuild: string | null
  certificateEnabled: boolean
  publishedAt: string | null
  enrolledCount: number
  sections: Section[]
  instructor: { id: string; name: string; avatar: string | null } | null
}

type Enrollment = {
  courseId: string
  progress: {
    percentage: number
    resumeLessonId: string | null
  }
}

type PathContext = {
  slug: string
  title: string
  step: number
  total: number
  locked: boolean
  unlockReason: string | null
  previousCourseTitle: string | null
}

type PathEntry = {
  id: string
  step: number
  locked: boolean
  unlockReason: string | null
  previousCourseTitle: string | null
}

function formatHours(minutes: number | null) {
  if (!minutes || minutes <= 0) return 'Self-paced'
  if (minutes < 60) return `${minutes} min`
  return `${Math.round((minutes / 60) * 10) / 10} hrs`
}

function formatDate(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function CourseDetailContent() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const courseId = params.id as string
  const pathSlug = searchParams.get('path')
  const { user, isLoaded } = useUser()

  const [course, setCourse] = useState<Course | null>(null)
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
  const [planActive, setPlanActive] = useState(false)
  const [pathContext, setPathContext] = useState<PathContext | null>(null)
  const [loading, setLoading] = useState(true)
  const [enrolling, setEnrolling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const courseRes = await fetch(`/api/catalog/courses/${courseId}`, {
        cache: 'no-store',
      })
      const courseData = await courseRes.json().catch(() => ({}))
      if (!courseRes.ok) throw new Error(courseData?.error || 'Course not found')
      setCourse(courseData.course)

      if (user) {
        const enrolledRes = await fetch('/api/me/courses', { cache: 'no-store' })
        if (enrolledRes.ok) {
          const enrolledData = await enrolledRes.json()
          const match = (enrolledData.courses ?? []).find(
            (item: Enrollment) => item.courseId === courseId
          )
          setEnrollment(match ?? null)
        }

        const planRes = await fetch('/api/me/plan', { cache: 'no-store' })
        if (planRes.ok) {
          const planData = await planRes.json().catch(() => ({}))
          setPlanActive(Boolean(planData?.planActive))
        }

        if (pathSlug) {
          const pathRes = await fetch(`/api/me/career-paths/${pathSlug}`, {
            cache: 'no-store',
          })
          if (pathRes.ok) {
            const pathData = await pathRes.json().catch(() => ({}))
            const entry = (pathData.courses ?? []).find(
              (item: PathEntry) => item.id === courseId
            )
            if (entry && pathData.path) {
              setPathContext({
                slug: pathData.path.slug,
                title: pathData.path.title,
                step: entry.step,
                total: (pathData.courses ?? []).length,
                locked: entry.locked,
                unlockReason: entry.unlockReason,
                previousCourseTitle: entry.previousCourseTitle,
              })
            }
          }
        } else {
          setPathContext(null)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Course not found')
    } finally {
      setLoading(false)
    }
  }, [courseId, user, pathSlug])

  useEffect(() => {
    if (!isLoaded) return
    void load()
  }, [isLoaded, load])

  const handleEnroll = async () => {
    if (!user) {
      const redirect = pathSlug
        ? `/student/courses/${courseId}?path=${pathSlug}`
        : `/student/courses/${courseId}`
      router.push(`/login?redirect_url=${encodeURIComponent(redirect)}`)
      return
    }
    if (pathContext?.locked) return

    setEnrolling(true)
    try {
      const res = await fetch(
        pathContext ? '/api/me/career-paths/enroll' : '/api/student/enroll',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            pathContext
              ? { courseId, pathSlug: pathContext.slug }
              : { courseId }
          ),
        }
      )
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Could not enroll')
      if (data.firstLessonId) {
        router.push(`/student/courses/${courseId}/play/${data.firstLessonId}`)
      } else {
        await load()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not enroll')
    } finally {
      setEnrolling(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <p className="text-sm text-slate-500">{error || 'Course not found'}</p>
        <Link href={pathContext ? `/student/career-paths/${pathContext.slug}` : '/student/career-paths'}>
          <Button variant="outline" className="mt-4">
            {pathContext ? 'Back to pathway' : 'Back to catalog'}
          </Button>
        </Link>
      </div>
    )
  }

  const totalLessons = course.sections.reduce(
    (sum, section) => sum + section.lessons.length,
    0
  )
  const firstPreview = course.sections
    .flatMap((section) => section.lessons)
    .find((lesson) => lesson.isPreview)
  const resumeLessonId = enrollment?.progress.resumeLessonId ?? firstPreview?.id ?? null
  const isEnrolled = Boolean(enrollment)
  const isCompleted = (enrollment?.progress.percentage ?? 0) >= 100 && isEnrolled
  const isLocked = Boolean(pathContext?.locked) && !isEnrolled

  const statusLabel = isLocked
    ? 'Locked'
    : isCompleted
      ? 'Completed'
      : isEnrolled
        ? 'In Progress'
        : planActive
          ? 'Not Enrolled'
          : 'Plan Required'

  const prerequisitesValue =
    course.prerequisites.length > 0
      ? course.prerequisites.join(', ')
      : pathContext?.previousCourseTitle
        ? pathContext.previousCourseTitle
        : 'Nil'

  const detailRows: Array<[string, string]> = [
    ['Prerequisites', prerequisitesValue],
    ['Course hours', formatHours(course.estimatedMinutes)],
    ['Assessments', 'Formative Quizzes'],
    ['Accreditation', 'Nil'],
  ]

  return (
    <div className="space-y-7">
      {pathContext ? (
        <div className="flex items-center gap-3 mb-4">
          <span className="text-sm font-medium text-slate-500">
            {pathContext.title}
          </span>
          <ArrowLeft className="h-3 w-3 text-slate-400" />
        </div>
      ) : (
        <div className="hidden">
          <span></span>
        </div>
      )}

      {pathContext ? (
        <Link
          href={`/student/career-paths/${pathContext.slug}`}
          className="inline-flex items-center gap-2 rounded-full border border-slate-800 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-900 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to {pathContext.title}
        </Link>
      ) : (
        <Link
          href="/student/career-paths"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" /> Back to career pathways
        </Link>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl bg-slate-700 text-white">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="space-y-5 p-6 md:p-9">
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wider">
                  {pathContext && (
                    <span className="rounded-full bg-white/15 px-2.5 py-1">
                      Course {pathContext.step} of {pathContext.total}
                    </span>
                  )}
                  <span className="rounded-full bg-white/10 px-2.5 py-1 capitalize">
                    {course.level}
                  </span>
                  {course.estimatedMinutes && (
                    <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1">
                      <Clock className="h-3 w-3" /> {formatHours(course.estimatedMinutes)}
                    </span>
                  )}
                  <span className="rounded-full bg-white/10 px-2.5 py-1">
                    {totalLessons} lessons
                  </span>
                  {course.certificateEnabled && (
                    <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-emerald-100">
                      Certificate
                    </span>
                  )}
                </div>

                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                  {course.title}
                </h1>

                {(course.subtitle || course.description) && (
                  <p className="max-w-2xl whitespace-pre-line text-base leading-relaxed text-slate-200">
                    {course.subtitle || course.description}
                  </p>
                )}

                <Collapsible>
                  <CollapsibleTrigger className="flex items-center gap-2 text-sm font-semibold text-white/90 transition hover:text-white">
                    View course details <ChevronDown className="h-4 w-4" />
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-3 space-y-3 text-sm leading-relaxed text-slate-200">
                    {course.description && (
                      <p className="whitespace-pre-line">{course.description}</p>
                    )}
                    {course.outcomes.length > 0 && (
                      <ul className="space-y-2">
                        {course.outcomes.map((outcome) => (
                          <li key={outcome} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                            {outcome}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CollapsibleContent>
                </Collapsible>

                {course.instructor && (
                  <p className="text-sm text-slate-300">
                    Instructor:{' '}
                    <span className="font-medium text-white">{course.instructor.name}</span>
                  </p>
                )}

                {course.publishedAt && (
                  <p className="text-xs text-slate-300">{formatDate(course.publishedAt)}</p>
                )}
              </div>

              <div className="relative min-h-[220px] bg-slate-800">
                {course.thumbnailUrl ? (
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-full min-h-[220px] items-center justify-center">
                    <GraduationCap className="h-14 w-14 text-slate-500" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <dl className="divide-y divide-slate-100">
              {detailRows.map(([label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-[minmax(0,160px)_minmax(0,1fr)] gap-4 px-5 py-3.5 text-sm"
                >
                  <dt className="font-medium text-slate-500">{label}:</dt>
                  <dd className="font-medium text-slate-700">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <InfoList title="What you will learn" items={course.outcomes} />
            <InfoList title="Prerequisites" items={course.prerequisites} />
          </div>

          {course.whatYouBuild && (
            <Card className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
              <h2 className="text-sm font-semibold uppercase tracking-widest text-blue-800">
                What you will build
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm text-blue-950">
                {course.whatYouBuild}
              </p>
            </Card>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-5">
              <h2 className="font-semibold text-slate-900">Curriculum</h2>
              <p className="text-xs text-slate-500">
                {course.sections.length} sections · {totalLessons} lessons
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {course.sections.map((section, index) => (
                <div key={section.id} className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    Section {index + 1}
                  </p>
                  <h3 className="mt-1 font-medium text-slate-900">{section.title}</h3>
                  <div className="mt-3 space-y-1">
                    {section.lessons.map((lesson) => {
                      const canOpen = isEnrolled || lesson.isPreview
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          disabled={!canOpen}
                          onClick={() =>
                            canOpen &&
                            router.push(
                              `/student/courses/${courseId}/play/${lesson.id}`
                            )
                          }
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                            canOpen
                              ? 'text-slate-700 hover:bg-slate-50 hover:text-blue-600'
                              : 'cursor-default text-slate-400'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {canOpen ? (
                              <PlayCircle className="h-4 w-4 text-blue-600" />
                            ) : (
                              <Lock className="h-4 w-4 text-slate-300" />
                            )}
                            {lesson.title}
                          </span>
                          <span className="flex items-center gap-2 text-xs">
                            {lesson.isPreview && (
                              <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-700">
                                Preview
                              </span>
                            )}
                            {lesson.duration && <span>{lesson.duration}</span>}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="h-fit lg:sticky lg:top-20">
          <Card className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
              <Users className="h-4 w-4" /> +{course.enrolledCount} enrolled
            </div>

            <div className="mt-4 rounded-full bg-slate-100 py-3 text-center text-sm font-semibold text-slate-500">
              {statusLabel}
            </div>

            <div className="mt-3 space-y-2">
              {isLocked ? (
                <Button
                  disabled
                  className="h-12 w-full rounded-xl bg-slate-100 text-slate-500"
                >
                  <Lock className="mr-2 h-4 w-4" /> Locked
                </Button>
              ) : isEnrolled ? (
                <Button
                  className="h-12 w-full rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                  onClick={() =>
                    resumeLessonId
                      ? router.push(
                          `/student/courses/${courseId}/play/${resumeLessonId}`
                        )
                      : router.push('/student/my-courses')
                  }
                >
                  {resumeLessonId ? 'Continue learning' : 'View my courses'}
                </Button>
              ) : planActive ? (
                <Button
                  className="h-12 w-full rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                  onClick={handleEnroll}
                  disabled={enrolling}
                >
                  {enrolling ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Enroll in course'
                  )}
                </Button>
              ) : (
                <Link href="/student/plan">
                  <Button className="h-12 w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800">
                    <Sparkles className="mr-2 h-4 w-4" /> Choose a plan
                  </Button>
                </Link>
              )}

              {firstPreview && !isEnrolled && (
                <Button
                  variant="outline"
                  className="h-11 w-full rounded-xl"
                  onClick={() =>
                    router.push(`/student/courses/${courseId}/play/${firstPreview.id}`)
                  }
                >
                  Watch preview lesson
                </Button>
              )}
            </div>

            {isLocked && pathContext && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Complete{' '}
                  <span className="font-semibold">
                    {pathContext.unlockReason ?? 'the previous course'}
                  </span>{' '}
                  to unlock enrollment.
                </span>
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                Course includes
              </p>
              <div className="mt-3 space-y-2.5 text-sm text-slate-700">
                <p className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-blue-600" /> {totalLessons} Lessons
                </p>
                {course.certificateEnabled && (
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Course
                    Certificate
                  </p>
                )}
                <p className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-600" /> Learn at your own pace
                </p>
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function InfoList({ title, items }: { title: string; items: string[] }) {
  return (
    <Card className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-500">
        {title}
      </h2>
      {items.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-slate-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-400">No items listed yet.</p>
      )}
    </Card>
  )
}

export default function CourseDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <CourseDetailContent />
    </Suspense>
  )
}
