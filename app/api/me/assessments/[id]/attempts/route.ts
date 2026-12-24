import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth/server'
import { badRequest, toErrorResponse } from '@/lib/http/errors'
import {
  assertSameOrigin,
  getClientIp,
  getUserAgent,
  parseJson,
} from '@/lib/http/request'
import { recordAudit } from '@/lib/services/audit-service'
import {
  startAssessmentAttempt,
  submitAssessmentAttempt,
} from '@/lib/services/skill-service'

const submitSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(50)),
})

function privateJson(body: unknown, init?: ResponseInit) {
  const response = NextResponse.json(body, init)
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req)
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response
    const ctx = authResult.context

    const { id } = await params
    if (!z.string().uuid().safeParse(id).success) {
      throw badRequest('A valid assessment id is required')
    }

    const result = await startAssessmentAttempt(ctx.profile.id, id)
    await recordAudit(ctx, {
      action: 'assessment.start',
      resourceType: 'assessment_attempt',
      resourceId: result.attempt.id,
      metadata: { assessmentId: id, attemptNo: result.attempt.attemptNo, resumed: result.resumed },
      ip: getClientIp(req),
      userAgent: getUserAgent(req),
    })

    return privateJson({ success: true, ...result }, { status: 201 })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req)
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response
    const ctx = authResult.context

    const { id } = await params
    if (!z.string().uuid().safeParse(id).success) {
      throw badRequest('A valid assessment id is required')
    }

    const parsed = submitSchema.safeParse(await parseJson(req))
    if (!parsed.success) {
      throw badRequest('Invalid answers', parsed.error.flatten())
    }

    const result = await submitAssessmentAttempt(ctx.profile.id, id, parsed.data.answers)

    await recordAudit(ctx, {
      action: result.passed ? 'assessment.pass' : 'assessment.submit',
      resourceType: 'assessment_attempt',
      resourceId: result.attempt.id,
      metadata: {
        assessmentId: id,
        attemptNo: result.attempt.attemptNo,
        percentage: result.attempt.percentage,
        passed: result.passed,
      },
      ip: getClientIp(req),
      userAgent: getUserAgent(req),
    })

    return privateJson({ success: true, ...result })
  } catch (error) {
    return toErrorResponse(error)
  }
}
