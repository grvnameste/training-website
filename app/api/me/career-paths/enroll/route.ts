import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth/server'
import { badRequest, notFound, toErrorResponse } from '@/lib/http/errors'
import { parseJson } from '@/lib/http/request'
import { enrollInCourse } from '@/lib/services/enrollment-service'
import { getCareerPathWithCourses, assertCareerPathCourseUnlocked } from '@/lib/services/career-path-service'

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
    const detail = await getCareerPathWithCourses(authResult.context.profile.id, pathSlug)
    if (!detail) throw notFound('Career pathway not found')

    try {
      await assertCareerPathCourseUnlocked(
        authResult.context.profile.id,
        detail.path.id,
        courseId
      )
    } catch (error: any) {
      if (error?.code === 'PLAN_REQUIRED') {
        throw conflict(
          'PLAN_REQUIRED',
          'Choose a plan to unlock every course and career pathway.'
        )
      }
      throw error
    }

    const result = await enrollInCourse(authResult.context, courseId)
    return NextResponse.json({ ...result, pathSlug })
  } catch (error) {
    return toErrorResponse(error)
  }
}