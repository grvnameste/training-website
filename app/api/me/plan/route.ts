import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/server'
import { toErrorResponse } from '@/lib/http/errors'
import { getStudentPlan, listPlans } from '@/lib/services/plan-service'

export async function GET() {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const [planState, availablePlans] = await Promise.all([
      getStudentPlan(authResult.context.profile.id),
      listPlans(),
    ])

    return NextResponse.json({ ...planState, availablePlans })
  } catch (error) {
    return toErrorResponse(error)
  }
}
