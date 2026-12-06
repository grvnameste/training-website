import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth/server'
import { db } from '@/lib/db'
import { and, eq } from 'drizzle-orm'
import { badRequest, conflict, notFound, toErrorResponse } from '@/lib/http/errors'
import { parseJson } from '@/lib/http/request'
import { enrollInCourse } from '@/lib/services/enrollment-service'
import { getCareerPathWithCourses, assertCareerPathCourseUnlocked } from '@/lib/services/career-path-service'
import { careerPaths } from '@/lib/db/schema'

const enrollSchema = z.object({
  pathSlug: z.string().min(1).max(120),
  courseId: z.string().uuid(),
})

export async function POST(req: Request) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const parsed = enrollSchema.safeParse(await parseJson(req))
    if (!parsed.success) {
      throw badRequest('Invalid pathway enrollment request', parsed.error.flatten())
    }

    const { pathSlug, courseId } = parsed.data
    // Look up the career path by slug to get its ID
    const [path] = await db
      .select({ id: careerPaths.id })
      .from(careerPaths)
      .where(eq(careerPaths.slug, pathSlug))
      .limit(1)

    if (!path) throw notFound('Career pathway not found')

    const detail = await getCareerPathWithCourses(path.id)
    if (!detail) throw notFound('Career pathway not found')

    const unlocked = await assertCareerPathCourseUnlocked(
      authResult.context.profile.id,
      detail.id,
      courseId
    )
    if (!unlocked.unlocked) {
      if (unlocked.reason === 'plan_required') {
        throw conflict(
          'PLAN_REQUIRED',
          'Choose a plan to unlock every course and career pathway.'
        )
      }
      throw badRequest('Course not unlocked', unlocked.reason)
    }

    const result = await enrollInCourse(authResult.context, courseId)
    return NextResponse.json({ ...result, pathSlug })
  } catch (error) {
    return toErrorResponse(error)
  }
}