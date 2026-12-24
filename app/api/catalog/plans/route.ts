import { NextResponse } from 'next/server'
import { toErrorResponse } from '@/lib/http/errors'
import { listPlans } from '@/lib/services/plan-service'

export async function GET() {
  try {
    const plans = await listPlans()
    return NextResponse.json({ plans, total: plans.length })
  } catch (error) {
    return toErrorResponse(error)
  }
}
