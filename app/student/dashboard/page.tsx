<<<<<<< HEAD
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Flame,
  FolderKanban,
  Gift,
  Loader2,
  PlayCircle,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils'
import { StreakCalendar } from './_components/streak-calendar'

interface CourseProgress {
  totalLessons: number
  completedLessons: number
  percentage: number
  resumeLessonId: string | null
}

interface DashboardCourse {
  courseId: string
  title: string
  description: string | null
  thumbnailUrl: string | null
  price: string | null
  progress: CourseProgress
}

interface Recommendation {
  id: string
  title: string
  subtitle: string | null
  thumbnailUrl: string | null
  price: number
  level: string
  reason: string
}

interface DashboardPayload {
  continueLearning: {
    courseId: string
    courseTitle: string
    lessonId: string
    lessonTitle: string
    positionSeconds: number
    percentage: number
  } | null
  courses: DashboardCourse[]
  onboardingCompleted: boolean
  recommendations?: Recommendation[]
  assignments?: {
    id: string
    title: string
    courseTitle: string
    dueAt: string | null
    isRequired: boolean
    isOverdue: boolean
    canSubmit: boolean
    latestSubmission: { status: string; attempt: number } | null
  }[]
  assignmentCounts?: { total: number; pending: number; overdue: number }
  projects?: {
    id: string
    templateTitle: string
    courseTitle: string
    status: string
    progress: number
    totalMilestones: number
    approvedMilestones: number
    currentMilestoneId: string | null
    currentMilestoneTitle: string | null
    currentMilestoneDueAt: string | null
    dueSoonMilestones: number
    overdueMilestones: number
  }[]
  availableProjects?: number
  projectCounts?: {
    total: number
    active: number
    completed: number
    available: number
    dueSoonMilestones: number
    overdueMilestones: number
  }
  nextActions?: {
    kind: 'assignment' | 'project'
    label: string
    detail: string
    href: string
    tone: 'danger' | 'warning' | 'info'
  }[]
}

const TABS = ['Summary', 'Metrics', 'Bookmarks'] as const
type Tab = (typeof TABS)[number]

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  noteTone = 'emerald',
  valueClassName,
  href,
}: {
  icon: typeof Trophy
  label: string
  value: string | number
  note?: string
  noteTone?: 'emerald' | 'muted'
  valueClassName?: string
  href?: string
}) {
  const body = (
    <div className="flex h-full flex-col justify-between gap-6 rounded-2xl bg-slate-50/80 px-5 py-5 ring-1 ring-slate-100 transition hover:bg-slate-50">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Icon size={18} strokeWidth={1.8} className="text-indigo-500" />
          {label}
        </div>
        {href && <ArrowUpRight size={16} className="text-slate-400" />}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p
          className={cn(
            'text-[32px] font-semibold leading-none tracking-tight text-slate-900',
            valueClassName
          )}
        >
          {value}
        </p>
        {note && (
          <p
            className={cn(
              'text-[11px] font-medium',
              noteTone === 'muted' ? 'text-slate-400' : 'text-emerald-500'
            )}
          >
            {note}
          </p>
        )}
      </div>
    </div>
  )

  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  )
}

function EmptyPanel({
  title = 'Nothing to show here',
  description = "There is no data to show here yet, either because you haven't completed any course or you haven't started any course.",
}: {
  title?: string
  description?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
        {description}
      </p>
    </div>
  )
}

function SectionHeading({
  title,
  action,
}: {
  title: string
  action?: { label: string; href: string }
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-semibold tracking-tight text-slate-900">
        {title}
      </h2>
      {action && (
        <Link
          href={action.href}
          className="text-xs font-medium text-slate-500 transition hover:text-slate-900"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}

export default function StudentDashboard() {
  const router = useRouter()
  const { user, isLoaded } = useUser()
  const [data, setData] = useState<DashboardPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('Summary')

  useEffect(() => {
    if (!isLoaded) return
    if (!user) {
      router.replace('/login')
      return
    }

    let active = true
    fetch('/api/me/dashboard', { cache: 'no-store' })
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(payload?.error || 'Could not load your dashboard')
        return payload as DashboardPayload
      })
      .then((payload) => {
        if (active) setData(payload)
      })
      .catch((err: any) => {
        if (active) setError(err?.message || 'Could not load your dashboard')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [isLoaded, user, router])

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        <p className="text-sm font-medium text-slate-500">
          Loading your learning plan…
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-red-50 p-8 text-center ring-1 ring-red-100">
        <p className="text-sm font-medium text-red-800">{error}</p>
        <Button
          className="mt-4 rounded-xl border-red-200 bg-white"
          variant="outline"
          onClick={() => router.refresh()}
        >
          Try again
        </Button>
      </div>
    )
  }

  const courses = data?.courses ?? []
  const continueLearning = data?.continueLearning ?? null
  const assignments = data?.assignments ?? []
  const projects = data?.projects ?? []
  const recommendations = data?.recommendations ?? []
  const nextActions = data?.nextActions ?? []
  const projectCounts = data?.projectCounts

  const totalLessons = courses.reduce(
    (sum, course) => sum + course.progress.totalLessons,
    0
  )
  const completedLessons = courses.reduce(
    (sum, course) => sum + course.progress.completedLessons,
    0
  )
  const hasProgress = totalLessons > 0

  const rankProgress = (
    <section className="rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Rank &amp; Score progress
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            An exciting exercise is waiting for you
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600">
            <Trophy size={13} /> Rank : Unranked
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600">
            <CalendarDays size={13} /> Score : {completedLessons}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
            <CalendarDays size={13} /> This Week
          </span>
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-white p-1">
        {!hasProgress ? (
          <EmptyPanel />
        ) : (
          <div className="divide-y divide-slate-100">
            {courses.map((course) => (
              <div key={course.courseId} className="px-4 py-3.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-slate-700">
                    {course.title}
                  </span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-500">
                    {course.progress.completedLessons}/{course.progress.totalLessons}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-900/80 transition-all"
                    style={{ width: `${course.progress.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )

  const streakCard = (
    <section className="rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100">
      <h2 className="text-lg font-semibold tracking-tight text-slate-900">
        Streak
      </h2>
      <p className="mt-0.5 text-xs text-slate-500">
        An exciting exercise is waiting for you
      </p>
      <div className="mt-4">
        <StreakCalendar />
      </div>
    </section>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-[28px]">
          Global Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Global dashboard reflecting your stats across ReadNRevise.
        </p>
      </div>

      <div className="flex items-center gap-1">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              'rounded-xl px-4 py-2 text-sm transition',
              tab === item
                ? 'bg-slate-100 font-semibold text-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === 'Summary' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Trophy}
              label="Platform Rank"
              value="Unranked"
              note="Unranked"
              href="/student/activity"
            />
            <StatCard
              icon={CalendarDays}
              label="Platform Score"
              value={completedLessons}
              note="Lessons completed"
              href="/student/result"
            />
            <StatCard
              icon={Flame}
              label="Platform Streak"
              value={0}
              note="days"
            />
            <StatCard
              icon={Gift}
              label="Daily Challenge"
              value="Coming Soon"
              valueClassName="text-[26px] leading-tight text-indigo-600"
              note="Stay tuned"
              noteTone="muted"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">{rankProgress}</div>
            {streakCard}
          </div>

          {continueLearning ? (
            <section className="flex flex-col gap-4 rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  <PlayCircle size={14} /> Continue learning
                </p>
                <h2 className="mt-1.5 truncate text-xl font-semibold tracking-tight text-slate-900">
                  {continueLearning.lessonTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {continueLearning.courseTitle} · {continueLearning.percentage}%
                  complete
                  {continueLearning.positionSeconds > 0
                    ? ` · resume at ${Math.floor(continueLearning.positionSeconds / 60)}m`
                    : ''}
                </p>
              </div>
              <Link
                href={`/student/courses/${continueLearning.courseId}/play/${continueLearning.lessonId}`}
                className="shrink-0"
              >
                <Button className="h-11 rounded-xl bg-slate-900 px-6 text-white hover:bg-slate-800">
                  Resume lesson <ArrowRight size={16} />
                </Button>
              </Link>
            </section>
          ) : (
            <section className="rounded-2xl bg-slate-50/80 p-6 text-center ring-1 ring-slate-100">
              <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
              <h2 className="mt-2.5 text-base font-semibold text-slate-900">
                {courses.length > 0 ? 'You are caught up' : 'Start your first course'}
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                {courses.length > 0
                  ? 'Every lesson in your current courses is complete. Explore the catalog for your next path.'
                  : 'Choose a published course and your next lesson will appear here.'}
              </p>
              <Link href="/student/courses">
                <Button className="mt-4 h-10 rounded-xl bg-slate-900 px-5 text-white hover:bg-slate-800">
                  Explore courses <ArrowRight size={15} />
                </Button>
              </Link>
            </section>
          )}

          {nextActions.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {nextActions.map((action) => (
                <Link
                  key={`${action.kind}-${action.href}`}
                  href={action.href}
                  className="group flex items-start justify-between gap-3 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-100 transition hover:bg-slate-50"
                >
                  <div className="flex items-start gap-2.5">
                    {action.tone === 'danger' ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    ) : action.kind === 'project' ? (
                      <FolderKanban className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    ) : (
                      <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {action.label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {action.detail}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-slate-600" />
                </Link>
              ))}
            </div>
          )}

          {(projectCounts?.total ?? 0) + (projectCounts?.available ?? 0) > 0 && (
            <div>
              <SectionHeading
                title="Projects"
                action={{ label: 'View all', href: '/student/projects' }}
              />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Active', value: projectCounts?.active ?? 0 },
                  { label: 'Completed', value: projectCounts?.completed ?? 0 },
                  { label: 'Due soon', value: projectCounts?.dueSoonMilestones ?? 0 },
                  { label: 'Overdue', value: projectCounts?.overdueMilestones ?? 0 },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl bg-slate-50/80 px-4 py-3 ring-1 ring-slate-100"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {stat.label}
                    </p>
                    <p
                      className={cn(
                        'mt-1 text-2xl font-semibold tabular-nums',
                        stat.label === 'Overdue' && stat.value > 0
                          ? 'text-red-600'
                          : 'text-slate-900'
                      )}
                    >
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {projects.length > 0 && (
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  {projects.slice(0, 2).map((project) => (
                    <div
                      key={project.id}
                      className="rounded-2xl bg-white p-5 ring-1 ring-slate-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {project.courseTitle}
                          </p>
                          <h3 className="mt-1 truncate font-semibold text-slate-900">
                            {project.templateTitle}
                          </h3>
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600">
                          {project.status}
                        </span>
                      </div>

                      {project.currentMilestoneTitle && (
                        <p className="mt-2 text-xs text-slate-500">
                          Next: {project.currentMilestoneTitle}
                          {project.currentMilestoneDueAt
                            ? ` · due ${new Date(
                                project.currentMilestoneDueAt
                              ).toLocaleDateString()}`
                            : ''}
                        </p>
                      )}

                      {(project.overdueMilestones > 0 ||
                        project.dueSoonMilestones > 0) && (
                        <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                          {project.overdueMilestones > 0 && (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700">
                              {project.overdueMilestones} overdue
                            </span>
                          )}
                          {project.dueSoonMilestones > 0 && (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                              {project.dueSoonMilestones} due soon
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-3 space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>
                            {project.approvedMilestones}/{project.totalMilestones}{' '}
                            milestones
                          </span>
                          <span className="font-semibold text-slate-700">
                            {project.progress}%
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-slate-900/80"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                      </div>

                      <Button
                        className="mt-3 w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => router.push(`/student/projects/${project.id}`)}
                      >
                        Open project <ArrowRight size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {assignments.length > 0 && (
            <div>
              <SectionHeading
                title="Assignments"
                action={{ label: 'View all', href: '/student/assignments' }}
              />
              <div className="grid gap-4 md:grid-cols-2">
                {assignments.slice(0, 4).map((assignment) => {
                  const status = assignment.latestSubmission?.status
                  return (
                    <div
                      key={assignment.id}
                      className="rounded-2xl bg-white p-4 ring-1 ring-slate-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {assignment.courseTitle}
                          </p>
                          <h3 className="mt-1 truncate font-semibold text-slate-900">
                            {assignment.title}
                          </h3>
                        </div>
                        {assignment.isOverdue ? (
                          <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                            Overdue
                          </span>
                        ) : assignment.isRequired && !status ? (
                          <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            Due
                          </span>
                        ) : status ? (
                          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600">
                            {status.replace('_', ' ')}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        {assignment.dueAt
                          ? `Due ${new Date(assignment.dueAt).toLocaleDateString()}`
                          : 'No deadline'}
                      </p>
                      <Button
                        variant="outline"
                        className="mt-3 w-full rounded-xl border-slate-200"
                        onClick={() =>
                          router.push(`/student/assignments/${assignment.id}`)
                        }
                      >
                        <ClipboardList size={15} />
                        {status ? 'View feedback' : 'Open assignment'}
                      </Button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {!data?.onboardingCompleted && (
            <div className="flex flex-col gap-4 rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Personalize your learning path
                  </p>
                  <p className="text-sm text-slate-500">
                    Tell us your goal and weekly availability. This is optional and
                    does not lock any course.
                  </p>
                </div>
              </div>
              <Link href="/student/onboarding" className="shrink-0">
                <Button
                  variant="outline"
                  className="rounded-xl border-slate-200 bg-white"
                >
                  Personalize
                </Button>
              </Link>
            </div>
          )}

          {recommendations.length > 0 && (
            <div>
              <SectionHeading
                title="Recommended for you"
                action={{ label: 'Edit preferences', href: '/student/onboarding' }}
              />
              <div className="grid gap-4 md:grid-cols-3">
                {recommendations.slice(0, 3).map((course) => (
                  <div
                    key={course.id}
                    className="flex flex-col rounded-2xl bg-white p-5 ring-1 ring-slate-200"
                  >
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 capitalize">
                        {course.level}
                      </span>
                      <span>{course.price === 0 ? 'Free' : `₹${course.price}`}</span>
                    </div>
                    <h3 className="mt-3 line-clamp-2 font-semibold text-slate-900">
                      {course.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {course.subtitle || course.reason}
                    </p>
                    <p className="mt-2 text-xs font-medium text-emerald-600">
                      {course.reason}
                    </p>
                    <Button
                      variant="outline"
                      className="mt-auto w-full rounded-xl border-slate-200"
                      onClick={() => router.push(`/student/courses/${course.id}`)}
                    >
                      View course
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <SectionHeading
              title="Your courses"
              action={{ label: 'Browse catalog', href: '/student/courses' }}
            />

            {courses.length === 0 ? (
              <div className="rounded-2xl bg-slate-50/80 p-8 text-center ring-1 ring-slate-100">
                <p className="text-sm text-slate-500">
                  You are not enrolled in any courses yet.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {courses.map((course) => (
                  <div
                    key={course.courseId}
                    className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200"
                  >
                    <div className="h-36 w-full bg-slate-100">
                      {course.thumbnailUrl ? (
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <BookOpen className="h-9 w-9 text-slate-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-5 pt-4">
                      <div>
                        <h3 className="line-clamp-2 font-semibold text-slate-900">
                          {course.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {course.description ||
                            'Structured learning with practical lessons.'}
                        </p>
                      </div>

                      <div className="mt-auto space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <CheckCircle2 size={14} className="text-emerald-500" />
                            {course.progress.completedLessons}/
                            {course.progress.totalLessons} lessons
                          </span>
                          <span className="font-semibold text-slate-700">
                            {course.progress.percentage}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-slate-900/80 transition-all"
                            style={{ width: `${course.progress.percentage}%` }}
                          />
                        </div>
                      </div>

                      <Button
                        className="w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => {
                          const lessonId = course.progress.resumeLessonId
                          router.push(
                            lessonId
                              ? `/student/courses/${course.courseId}/play/${lessonId}`
                              : `/student/courses/${course.courseId}`
                          )
                        }}
                      >
                        {course.progress.completedLessons > 0
                          ? 'Resume'
                          : 'Start learning'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'Metrics' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={CalendarDays}
              label="Lessons completed"
              value={completedLessons}
              note={`of ${totalLessons}`}
              noteTone="muted"
            />
            <StatCard
              icon={BookOpen}
              label="Enrolled courses"
              value={courses.length}
              note={`${courses.filter((c) => c.progress.percentage >= 100).length} finished`}
            />
            <StatCard
              icon={ClipboardList}
              label="Assignments"
              value={data?.assignmentCounts?.total ?? 0}
              note={`${data?.assignmentCounts?.pending ?? 0} pending`}
              noteTone="muted"
            />
            <StatCard
              icon={FolderKanban}
              label="Projects"
              value={projectCounts?.total ?? 0}
              note={`${projectCounts?.completed ?? 0} completed`}
              noteTone="muted"
            />
          </div>

          <section className="rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Course progress
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Lesson completion across your enrolled courses
            </p>
            <div className="mt-4 rounded-xl bg-white">
              {courses.length === 0 ? (
                <EmptyPanel />
              ) : (
                <div className="divide-y divide-slate-100">
                  {courses.map((course) => (
                    <div key={course.courseId} className="px-4 py-3.5">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate font-medium text-slate-700">
                          {course.title}
                        </span>
                        <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-500">
                          {course.progress.completedLessons}/
                          {course.progress.totalLessons} lessons ·{' '}
                          {course.progress.percentage}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-slate-900/80 transition-all"
                          style={{ width: `${course.progress.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'Bookmarks' && (
        <section className="rounded-2xl bg-slate-50/80 ring-1 ring-slate-100">
          <EmptyPanel
            title="No bookmarks yet"
            description="Lessons you bookmark while learning will show up here for quick access."
          />
        </section>
      )}
    </div>
  )
}
=======
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Flame,
  FolderKanban,
  Gift,
  Loader2,
  PlayCircle,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils'
import { StreakCalendar } from './_components/streak-calendar'

interface CourseProgress {
  totalLessons: number
  completedLessons: number
  percentage: number
  resumeLessonId: string | null
}

interface DashboardCourse {
  courseId: string
  title: string
  description: string | null
  thumbnailUrl: string | null
  progress: CourseProgress
}

interface Recommendation {
  id: string
  title: string
  subtitle: string | null
  thumbnailUrl: string | null
  level: string
  reason: string
}

interface DashboardPayload {
  continueLearning: {
    courseId: string
    courseTitle: string
    lessonId: string
    lessonTitle: string
    positionSeconds: number
    percentage: number
  } | null
  courses: DashboardCourse[]
  onboardingCompleted: boolean
  recommendations?: Recommendation[]
  assignments?: {
    id: string
    title: string
    courseTitle: string
    dueAt: string | null
    isRequired: boolean
    isOverdue: boolean
    canSubmit: boolean
    latestSubmission: { status: string; attempt: number } | null
  }[]
  assignmentCounts?: { total: number; pending: number; overdue: number }
  projects?: {
    id: string
    templateTitle: string
    courseTitle: string
    status: string
    progress: number
    totalMilestones: number
    approvedMilestones: number
    currentMilestoneId: string | null
    currentMilestoneTitle: string | null
    currentMilestoneDueAt: string | null
    dueSoonMilestones: number
    overdueMilestones: number
  }[]
  availableProjects?: number
  projectCounts?: {
    total: number
    active: number
    completed: number
    available: number
    dueSoonMilestones: number
    overdueMilestones: number
  }
  nextActions?: {
    kind: 'assignment' | 'project'
    label: string
    detail: string
    href: string
    tone: 'danger' | 'warning' | 'info'
  }[]
}

const TABS = ['Summary', 'Metrics', 'Bookmarks'] as const
type Tab = (typeof TABS)[number]

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  noteTone = 'emerald',
  valueClassName,
  href,
}: {
  icon: typeof Trophy
  label: string
  value: string | number
  note?: string
  noteTone?: 'emerald' | 'muted'
  valueClassName?: string
  href?: string
}) {
  const body = (
    <div className="flex h-full flex-col justify-between gap-6 rounded-2xl bg-slate-50/80 px-5 py-5 ring-1 ring-slate-100 transition hover:bg-slate-50">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Icon size={18} strokeWidth={1.8} className="text-indigo-500" />
          {label}
        </div>
        {href && <ArrowUpRight size={16} className="text-slate-400" />}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p
          className={cn(
            'text-[32px] font-semibold leading-none tracking-tight text-slate-900',
            valueClassName
          )}
        >
          {value}
        </p>
        {note && (
          <p
            className={cn(
              'text-[11px] font-medium',
              noteTone === 'muted' ? 'text-slate-400' : 'text-emerald-500'
            )}
          >
            {note}
          </p>
        )}
      </div>
    </div>
  )

  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  )
}

function EmptyPanel({
  title = 'Nothing to show here',
  description = "There is no data to show here yet, either because you haven't completed any course or you haven't started any course.",
}: {
  title?: string
  description?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
        {description}
      </p>
    </div>
  )
}

function SectionHeading({
  title,
  action,
}: {
  title: string
  action?: { label: string; href: string }
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-semibold tracking-tight text-slate-900">
        {title}
      </h2>
      {action && (
        <Link
          href={action.href}
          className="text-xs font-medium text-slate-500 transition hover:text-slate-900"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}

export default function StudentDashboard() {
  const router = useRouter()
  const { user, isLoaded } = useUser()
  const [data, setData] = useState<DashboardPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('Summary')

  useEffect(() => {
    if (!isLoaded) return
    if (!user) {
      router.replace('/login')
      return
    }

    let active = true
    fetch('/api/me/dashboard', { cache: 'no-store' })
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(payload?.error || 'Could not load your dashboard')
        return payload as DashboardPayload
      })
      .then((payload) => {
        if (active) setData(payload)
      })
      .catch((err: any) => {
        if (active) setError(err?.message || 'Could not load your dashboard')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [isLoaded, user, router])

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        <p className="text-sm font-medium text-slate-500">
          Loading your learning plan…
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-red-50 p-8 text-center ring-1 ring-red-100">
        <p className="text-sm font-medium text-red-800">{error}</p>
        <Button
          className="mt-4 rounded-xl border-red-200 bg-white"
          variant="outline"
          onClick={() => router.refresh()}
        >
          Try again
        </Button>
      </div>
    )
  }

  const courses = data?.courses ?? []
  const continueLearning = data?.continueLearning ?? null
  const assignments = data?.assignments ?? []
  const projects = data?.projects ?? []
  const recommendations = data?.recommendations ?? []
  const nextActions = data?.nextActions ?? []
  const projectCounts = data?.projectCounts

  const totalLessons = courses.reduce(
    (sum, course) => sum + course.progress.totalLessons,
    0
  )
  const completedLessons = courses.reduce(
    (sum, course) => sum + course.progress.completedLessons,
    0
  )
  const hasProgress = totalLessons > 0

  const rankProgress = (
    <section className="rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Rank &amp; Score progress
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            An exciting exercise is waiting for you
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600">
            <Trophy size={13} /> Rank : Unranked
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600">
            <CalendarDays size={13} /> Score : {completedLessons}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
            <CalendarDays size={13} /> This Week
          </span>
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-white p-1">
        {!hasProgress ? (
          <EmptyPanel />
        ) : (
          <div className="divide-y divide-slate-100">
            {courses.map((course) => (
              <div key={course.courseId} className="px-4 py-3.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-slate-700">
                    {course.title}
                  </span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-500">
                    {course.progress.completedLessons}/{course.progress.totalLessons}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-900/80 transition-all"
                    style={{ width: `${course.progress.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )

  const streakCard = (
    <section className="rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100">
      <h2 className="text-lg font-semibold tracking-tight text-slate-900">
        Streak
      </h2>
      <p className="mt-0.5 text-xs text-slate-500">
        An exciting exercise is waiting for you
      </p>
      <div className="mt-4">
        <StreakCalendar />
      </div>
    </section>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-[28px]">
          Global Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Global dashboard reflecting your stats across ReadNRevise.
        </p>
      </div>

      <div className="flex items-center gap-1">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              'rounded-xl px-4 py-2 text-sm transition',
              tab === item
                ? 'bg-slate-100 font-semibold text-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === 'Summary' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Trophy}
              label="Platform Rank"
              value="Unranked"
              note="Unranked"
              href="/student/activity"
            />
            <StatCard
              icon={CalendarDays}
              label="Platform Score"
              value={completedLessons}
              note="Lessons completed"
              href="/student/result"
            />
            <StatCard
              icon={Flame}
              label="Platform Streak"
              value={0}
              note="days"
            />
            <StatCard
              icon={Gift}
              label="Daily Challenge"
              value="Coming Soon"
              valueClassName="text-[26px] leading-tight text-indigo-600"
              note="Stay tuned"
              noteTone="muted"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">{rankProgress}</div>
            {streakCard}
          </div>

          {continueLearning ? (
            <section className="flex flex-col gap-4 rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  <PlayCircle size={14} /> Continue learning
                </p>
                <h2 className="mt-1.5 truncate text-xl font-semibold tracking-tight text-slate-900">
                  {continueLearning.lessonTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {continueLearning.courseTitle} · {continueLearning.percentage}%
                  complete
                  {continueLearning.positionSeconds > 0
                    ? ` · resume at ${Math.floor(continueLearning.positionSeconds / 60)}m`
                    : ''}
                </p>
              </div>
              <Link
                href={`/student/courses/${continueLearning.courseId}/play/${continueLearning.lessonId}`}
                className="shrink-0"
              >
                <Button className="h-11 rounded-xl bg-slate-900 px-6 text-white hover:bg-slate-800">
                  Resume lesson <ArrowRight size={16} />
                </Button>
              </Link>
            </section>
          ) : (
            <section className="rounded-2xl bg-slate-50/80 p-6 text-center ring-1 ring-slate-100">
              <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
              <h2 className="mt-2.5 text-base font-semibold text-slate-900">
                {courses.length > 0 ? 'You are caught up' : 'Start your first course'}
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                {courses.length > 0
                  ? 'Every lesson in your current courses is complete. Explore the catalog for your next path.'
                  : 'Choose a published course and your next lesson will appear here.'}
              </p>
              <Link href="/student/career-paths">
                <Button className="mt-4 h-10 rounded-xl bg-slate-900 px-5 text-white hover:bg-slate-800">
                  Explore career paths <ArrowRight size={15} />
                </Button>
              </Link>
            </section>
          )}

          {nextActions.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {nextActions.map((action) => (
                <Link
                  key={`${action.kind}-${action.href}`}
                  href={action.href}
                  className="group flex items-start justify-between gap-3 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-100 transition hover:bg-slate-50"
                >
                  <div className="flex items-start gap-2.5">
                    {action.tone === 'danger' ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    ) : action.kind === 'project' ? (
                      <FolderKanban className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    ) : (
                      <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {action.label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {action.detail}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-slate-600" />
                </Link>
              ))}
            </div>
          )}

          {(projectCounts?.total ?? 0) + (projectCounts?.available ?? 0) > 0 && (
            <div>
              <SectionHeading
                title="Projects"
                action={{ label: 'View all', href: '/student/projects' }}
              />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Active', value: projectCounts?.active ?? 0 },
                  { label: 'Completed', value: projectCounts?.completed ?? 0 },
                  { label: 'Due soon', value: projectCounts?.dueSoonMilestones ?? 0 },
                  { label: 'Overdue', value: projectCounts?.overdueMilestones ?? 0 },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl bg-slate-50/80 px-4 py-3 ring-1 ring-slate-100"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {stat.label}
                    </p>
                    <p
                      className={cn(
                        'mt-1 text-2xl font-semibold tabular-nums',
                        stat.label === 'Overdue' && stat.value > 0
                          ? 'text-red-600'
                          : 'text-slate-900'
                      )}
                    >
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {projects.length > 0 && (
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  {projects.slice(0, 2).map((project) => (
                    <div
                      key={project.id}
                      className="rounded-2xl bg-white p-5 ring-1 ring-slate-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {project.courseTitle}
                          </p>
                          <h3 className="mt-1 truncate font-semibold text-slate-900">
                            {project.templateTitle}
                          </h3>
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600">
                          {project.status}
                        </span>
                      </div>

                      {project.currentMilestoneTitle && (
                        <p className="mt-2 text-xs text-slate-500">
                          Next: {project.currentMilestoneTitle}
                          {project.currentMilestoneDueAt
                            ? ` · due ${new Date(
                                project.currentMilestoneDueAt
                              ).toLocaleDateString()}`
                            : ''}
                        </p>
                      )}

                      {(project.overdueMilestones > 0 ||
                        project.dueSoonMilestones > 0) && (
                        <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                          {project.overdueMilestones > 0 && (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700">
                              {project.overdueMilestones} overdue
                            </span>
                          )}
                          {project.dueSoonMilestones > 0 && (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                              {project.dueSoonMilestones} due soon
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-3 space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>
                            {project.approvedMilestones}/{project.totalMilestones}{' '}
                            milestones
                          </span>
                          <span className="font-semibold text-slate-700">
                            {project.progress}%
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-slate-900/80"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                      </div>

                      <Button
                        className="mt-3 w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => router.push(`/student/projects/${project.id}`)}
                      >
                        Open project <ArrowRight size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {assignments.length > 0 && (
            <div>
              <SectionHeading
                title="Assignments"
                action={{ label: 'View all', href: '/student/assignments' }}
              />
              <div className="grid gap-4 md:grid-cols-2">
                {assignments.slice(0, 4).map((assignment) => {
                  const status = assignment.latestSubmission?.status
                  return (
                    <div
                      key={assignment.id}
                      className="rounded-2xl bg-white p-4 ring-1 ring-slate-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {assignment.courseTitle}
                          </p>
                          <h3 className="mt-1 truncate font-semibold text-slate-900">
                            {assignment.title}
                          </h3>
                        </div>
                        {assignment.isOverdue ? (
                          <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                            Overdue
                          </span>
                        ) : assignment.isRequired && !status ? (
                          <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            Due
                          </span>
                        ) : status ? (
                          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600">
                            {status.replace('_', ' ')}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        {assignment.dueAt
                          ? `Due ${new Date(assignment.dueAt).toLocaleDateString()}`
                          : 'No deadline'}
                      </p>
                      <Button
                        variant="outline"
                        className="mt-3 w-full rounded-xl border-slate-200"
                        onClick={() =>
                          router.push(`/student/assignments/${assignment.id}`)
                        }
                      >
                        <ClipboardList size={15} />
                        {status ? 'View feedback' : 'Open assignment'}
                      </Button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {!data?.onboardingCompleted && (
            <div className="flex flex-col gap-4 rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Personalize your learning path
                  </p>
                  <p className="text-sm text-slate-500">
                    Tell us your goal and weekly availability. This is optional and
                    does not lock any course.
                  </p>
                </div>
              </div>
              <Link href="/student/onboarding" className="shrink-0">
                <Button
                  variant="outline"
                  className="rounded-xl border-slate-200 bg-white"
                >
                  Personalize
                </Button>
              </Link>
            </div>
          )}

          {recommendations.length > 0 && (
            <div>
              <SectionHeading
                title="Recommended for you"
                action={{ label: 'Edit preferences', href: '/student/onboarding' }}
              />
              <div className="grid gap-4 md:grid-cols-3">
                {recommendations.slice(0, 3).map((course) => (
                  <div
                    key={course.id}
                    className="flex flex-col rounded-2xl bg-white p-5 ring-1 ring-slate-200"
                  >
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 capitalize">
                        {course.level}
                      </span>
                    </div>
                    <h3 className="mt-3 line-clamp-2 font-semibold text-slate-900">
                      {course.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {course.subtitle || course.reason}
                    </p>
                    <p className="mt-2 text-xs font-medium text-emerald-600">
                      {course.reason}
                    </p>
                    <Button
                      variant="outline"
                      className="mt-auto w-full rounded-xl border-slate-200"
                      onClick={() => router.push(`/student/courses/${course.id}`)}
                    >
                      View course
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <SectionHeading
              title="Your courses"
              action={{ label: 'Browse career paths', href: '/student/career-paths' }}
            />

            {courses.length === 0 ? (
              <div className="rounded-2xl bg-slate-50/80 p-8 text-center ring-1 ring-slate-100">
                <p className="text-sm text-slate-500">
                  You are not enrolled in any courses yet.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {courses.map((course) => (
                  <div
                    key={course.courseId}
                    className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200"
                  >
                    <div className="h-36 w-full bg-slate-100">
                      {course.thumbnailUrl ? (
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <BookOpen className="h-9 w-9 text-slate-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-5 pt-4">
                      <div>
                        <h3 className="line-clamp-2 font-semibold text-slate-900">
                          {course.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {course.description ||
                            'Structured learning with practical lessons.'}
                        </p>
                      </div>

                      <div className="mt-auto space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <CheckCircle2 size={14} className="text-emerald-500" />
                            {course.progress.completedLessons}/
                            {course.progress.totalLessons} lessons
                          </span>
                          <span className="font-semibold text-slate-700">
                            {course.progress.percentage}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-slate-900/80 transition-all"
                            style={{ width: `${course.progress.percentage}%` }}
                          />
                        </div>
                      </div>

                      <Button
                        className="w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => {
                          const lessonId = course.progress.resumeLessonId
                          router.push(
                            lessonId
                              ? `/student/courses/${course.courseId}/play/${lessonId}`
                              : `/student/courses/${course.courseId}`
                          )
                        }}
                      >
                        {course.progress.completedLessons > 0
                          ? 'Resume'
                          : 'Start learning'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'Metrics' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={CalendarDays}
              label="Lessons completed"
              value={completedLessons}
              note={`of ${totalLessons}`}
              noteTone="muted"
            />
            <StatCard
              icon={BookOpen}
              label="Enrolled courses"
              value={courses.length}
              note={`${courses.filter((c) => c.progress.percentage >= 100).length} finished`}
            />
            <StatCard
              icon={ClipboardList}
              label="Assignments"
              value={data?.assignmentCounts?.total ?? 0}
              note={`${data?.assignmentCounts?.pending ?? 0} pending`}
              noteTone="muted"
            />
            <StatCard
              icon={FolderKanban}
              label="Projects"
              value={projectCounts?.total ?? 0}
              note={`${projectCounts?.completed ?? 0} completed`}
              noteTone="muted"
            />
          </div>

          <section className="rounded-2xl bg-slate-50/80 p-5 ring-1 ring-slate-100">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Course progress
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Lesson completion across your enrolled courses
            </p>
            <div className="mt-4 rounded-xl bg-white">
              {courses.length === 0 ? (
                <EmptyPanel />
              ) : (
                <div className="divide-y divide-slate-100">
                  {courses.map((course) => (
                    <div key={course.courseId} className="px-4 py-3.5">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate font-medium text-slate-700">
                          {course.title}
                        </span>
                        <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-500">
                          {course.progress.completedLessons}/
                          {course.progress.totalLessons} lessons ·{' '}
                          {course.progress.percentage}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-slate-900/80 transition-all"
                          style={{ width: `${course.progress.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'Bookmarks' && (
        <section className="rounded-2xl bg-slate-50/80 ring-1 ring-slate-100">
          <EmptyPanel
            title="No bookmarks yet"
            description="Lessons you bookmark while learning will show up here for quick access."
          />
        </section>
      )}
    </div>
  )
}
>>>>>>> 18dac10acb9c080abb3a97bedf8904e43cb6c81e
