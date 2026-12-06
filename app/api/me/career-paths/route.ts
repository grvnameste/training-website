import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/server'
import { toErrorResponse } from '@/lib/http/errors'
import { getCareerPathsWithCourses } from '@/lib/services/career-path-service'

export async function GET() {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const payload = await getCareerPathsWithCourses(authResult.context.profile.id)
    return NextResponse.json(payload)
  } catch (error) {
    return toErrorResponse(error)
  }
}