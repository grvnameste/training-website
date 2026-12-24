import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/server'
import { toErrorResponse } from '@/lib/http/errors'
import { assertSameOrigin } from '@/lib/http/request'
import { cancelPlan } from '@/lib/services/plan-service'

export async function POST(req: Request) {
  try {
    assertSameOrigin(req)
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const result = await cancelPlan(authResult.context)
    return NextResponse.json(result)
  } catch (error) {
    return toErrorResponse(error)
  }
}
