import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth/server'
import { badRequest, toErrorResponse } from '@/lib/http/errors'
import { getAssessmentForStudent } from '@/lib/services/skill-service'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const { id } = await params
    if (!z.string().uuid().safeParse(id).success) {
      throw badRequest('A valid assessment id is required')
    }

    const detail = await getAssessmentForStudent(authResult.context.profile.id, id)
    const response = NextResponse.json(detail)
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  } catch (error) {
    return toErrorResponse(error)
  }
}
