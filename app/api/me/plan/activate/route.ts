import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth/server'
import { badRequest, toErrorResponse } from '@/lib/http/errors'
import { assertSameOrigin, parseJson } from '@/lib/http/request'
import { activatePlan } from '@/lib/services/plan-service'

const activateSchema = z.object({
  planSlug: z.string().min(1).max(120),
})

export async function POST(req: Request) {
  try {
    assertSameOrigin(req)
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const parsed = activateSchema.safeParse(await parseJson(req))
    if (!parsed.success) {
      throw badRequest('Invalid plan request', parsed.error.flatten())
    }

    const result = await activatePlan(authResult.context, parsed.data.planSlug)
    return NextResponse.json(result)
  } catch (error) {
    return toErrorResponse(error)
  }
}
