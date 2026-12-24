import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth/server'
import { badRequest, conflict, notFound, toErrorResponse } from '@/lib/http/errors'
import { parseJson } from '@/lib/http/request'
import { getCareerPathsWithCourses, assertCareerPathCourseUnlocked } from '@/lib/services/career-path-service'

const selectSchema = z.object({
  slug: z.string().min(1).max(120),
})

export async function POST(req: Request) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const parsed = selectSchema.safeParse(await parseJson(req))
    if (!parsed.success) {
      throw badRequest('Invalid pathway selection', parsed.error.flatten())
    }

    const result = await getCareerPathsWithCourses()
    if (!result) throw notFound('Career pathway not found')

    const path = result.find((p) => p.slug === parsed.data.slug)
    if (!path) throw notFound('Career pathway not found')

    // Check if the first course is unlocked (as a representative check)
    const unlocked = path.courses.length > 0
      ? await assertCareerPathCourseUnlocked(authResult.context.profile.id, path.id, path.courses[0].id)
      : { unlocked: true }

    if (!unlocked.unlocked) {
      if (unlocked.reason === 'plan_required') {
        throw conflict(
          'PLAN_REQUIRED',
          'Choose a plan to unlock every course and career pathway.'
        )
      }
      throw badRequest('Course not unlocked', unlocked.reason)
    }

    return NextResponse.json({
      id: path.id,
      slug: path.slug,
      title: path.title,
      courses: path.courses,
      unlocked: unlocked.unlocked,
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}