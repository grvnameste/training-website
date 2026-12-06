'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { CheckCircle2, Loader2, Lock, PlayCircle, Sparkles } from 'lucide-react'
import { formatMinutes, PathIcon } from './path-visuals'

export type PathCourseRowData = {
  id: string
  title: string
  subtitle: string | null
  description: string | null
  thumbnailUrl: string | null
  level: string
  estimatedMinutes: number | null
  prerequisites: string[]
  step: number
  state: 'completed' | 'enrolled' | 'available' | 'locked' | 'no_plan'
  locked: boolean
  enrolled: boolean
  completed: boolean
  unlockReason: string | null
  resumeLessonId: string | null
  progress: {
    totalLessons: number
    completedLessons: number
    percentage: number
  }
}

const STATUS_STYLES: Record<PathCourseRowData['state'], string> = {
  completed: 'bg-emerald-50 text-emerald-700',
  enrolled: 'bg-blue-50 text-blue-700',
  available: 'bg-teal-50 text-teal-700',
  locked: 'bg-slate-100 text-slate-500',
  no_plan: 'bg-blue-50 text-blue-700',
}

const STATUS_LABELS: Record<PathCourseRowData['state'], string> = {
  completed: 'Completed',
  enrolled: 'In progress',
  available: 'Ready to start',
  locked: 'Locked',
  no_plan: 'Plan required',
}

export function PathCourseRow({
  course,
  pathSlug,
  totalCourses,
  accent,
  icon,
  index,
  enrolling,
  onEnroll,
}: {
  course: PathCourseRowData
  pathSlug: string
  totalCourses: number
  accent: string
  icon: string
  index: number
  enrolling: boolean
  onEnroll: (courseId: string) => void
}) {
  const courseHref = `/student/courses/${course.id}?path=${pathSlug}`
  const playHref = course.resumeLessonId
    ? `/student/courses/${course.id}/play/${course.resumeLessonId}`
    : courseHref
  const prerequisites =
    course.prerequisites.length > 0 ? course.prerequisites.join(', ') : 'NIL'

  return (
    <div
      className={`grid gap-6 rounded-2xl border border-slate-200 p-5 md:grid-cols-[240px_minmax(0,1fr)] md:p-6 ${
        index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'
      }`}
    >
      <div className="relative h-44 w-full overflow-hidden rounded-lg bg-slate-100 md:h-52">
        {course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <PathIcon icon={icon} accent={accent} size="md" />
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Course {course.step} of {totalCourses}
          </p>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[course.state]}`}
          >
            {STATUS_LABELS[course.state]}
          </span>
        </div>

        <h3 className="text-xl font-bold tracking-tight text-slate-800 md:text-2xl">
          {course.title}
        </h3>

        <div className="space-y-1 text-sm text-slate-700">
          <p>
            <span className="font-semibold">Duration:</span>{' '}
            {formatMinutes(course.estimatedMinutes)}
          </p>
          <p>
            <span className="font-semibold">Prerequisites:</span> {prerequisites}
          </p>
        </div>

        {course.description && (
          <p className="line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-slate-500">
            {course.description}
          </p>
        )}

        {(course.enrolled || course.completed) && course.progress.totalLessons > 0 && (
          <div className="max-w-md space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {course.progress.completedLessons}/{course.progress.totalLessons} lessons
              </span>
              <span className="font-semibold text-slate-700">
                {course.progress.percentage}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full ${
                  course.completed ? 'bg-emerald-600' : 'bg-blue-600'
                }`}
                style={{ width: `${course.progress.percentage}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {course.completed && (
            <Link href={courseHref}>
              <Button
                variant="outline"
                className="rounded-md border-slate-700 px-5 font-semibold text-slate-800 hover:bg-slate-900 hover:text-white"
              >
                <CheckCircle2 className="mr-2 h-4 w-4" /> Course completed
              </Button>
            </Link>
          )}

          {course.state === 'enrolled' && (
            <Link href={playHref}>
              <Button
                variant="outline"
                className="rounded-md border-slate-700 px-5 font-semibold text-slate-800 hover:bg-slate-900 hover:text-white"
              >
                <PlayCircle className="mr-2 h-4 w-4" /> Resume course
              </Button>
            </Link>
          )}

          {course.state === 'available' && (
            <Button
              onClick={() => onEnroll(course.id)}
              disabled={enrolling}
              className="rounded-md bg-blue-600 px-5 font-semibold text-white hover:bg-blue-700"
            >
              {enrolling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enrolling…
                </>
              ) : (
                'Enroll in course'
              )}
            </Button>
          )}

          {course.state === 'no_plan' && (
            <Link href="/student/plan">
              <Button className="rounded-md bg-slate-900 px-5 font-semibold text-white hover:bg-slate-800">
                <Sparkles className="mr-2 h-4 w-4" /> Choose a plan
              </Button>
            </Link>
          )}

          {course.state === 'locked' && (
            <Button
              disabled
              className="rounded-md bg-slate-100 px-5 font-semibold text-slate-500"
              aria-describedby={`locked-reason-${course.id}`}
            >
              <Lock className="mr-2 h-4 w-4" /> Locked
            </Button>
          )}

          <Link
            href={courseHref}
            className="text-sm font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline"
          >
            View course
          </Link>
        </div>

        {course.state === 'locked' && (
          <p id={`locked-reason-${course.id}`} className="text-xs text-slate-500">
            Complete{' '}
            <span className="font-semibold text-slate-700">
              {course.unlockReason ?? 'the previous course'}
            </span>{' '}
            to unlock this course.
          </p>
        )}

        {course.state === 'no_plan' && (
          <p className="text-xs text-slate-500">
            An active plan unlocks this course and every other pathway course.
          </p>
        )}
      </div>
    </div>
  )
}
