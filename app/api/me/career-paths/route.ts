import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/server'
import { toErrorResponse } from '@/lib/http/errors'
import { getCareerPathsWithCourses, selectCareerPath } from '@/lib/services/career-path-service'

export async function GET() {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const profileId = authResult.context.profile.id
    const paths = await getCareerPathsWithCourses()

    let activePath
    if (paths.length > 0) {
      activePath = selectCareerPath(profileId, paths[0].slug)
    }

    const payload = {
      paths,
      activePath: activePath ?? null,
    }
    return NextResponse.json(payload)
  } catch (error) {
    return toErrorResponse(error)
  }
}
