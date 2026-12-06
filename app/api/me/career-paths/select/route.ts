import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth/server'
import { badRequest, toErrorResponse } from '@/lib/http/errors'
import { parseJson } from '@/lib/http/request'
import { selectCareerPath } from '@/lib/services/career-path-service'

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

    const result = await selectCareerPath(authResult.context, parsed.data.slug)
    return NextResponse.json(result)
  } catch (error) {
    return toErrorResponse(error)
  }
}