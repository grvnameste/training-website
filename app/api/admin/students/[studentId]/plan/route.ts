import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { profiles } from '@/lib/db/schema'
import { requireAuth, type AuthContext } from '@/lib/auth/server'
import { badRequest, forbidden, notFound, toErrorResponse } from '@/lib/http/errors'
import { assertSameOrigin, parseJson } from '@/lib/http/request'
import { canManageCompany } from '@/lib/services/course-access-service'
import { activatePlan, getStudentPlan } from '@/lib/services/plan-service'

const grantSchema = z.object({
  planSlug: z.string().min(1).max(120),
  source: z.enum(['admin', 'org']).optional(),
})

async function assertStudentManage(ctx: AuthContext, studentId: string) {
  const [student] = await db
    .select({ id: profiles.id, companyId: profiles.companyId })
    .from(profiles)
    .where(eq(profiles.id, studentId))
    .limit(1)

  if (!student) throw notFound('Student not found')
  if (ctx.profile.id === student.id) return student
  if (!canManageCompany(ctx, student.companyId)) throw forbidden('Insufficient privileges')
  return student
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const { studentId } = await params
    await assertStudentManage(authResult.context, studentId)
    const planState = await getStudentPlan(studentId)
    return NextResponse.json(planState)
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    assertSameOrigin(req)
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const { studentId } = await params
    await assertStudentManage(authResult.context, studentId)

    const parsed = grantSchema.safeParse(await parseJson(req))
    if (!parsed.success) {
      throw badRequest('Invalid plan grant', parsed.error.flatten())
    }

    const result = await activatePlan(authResult.context, parsed.data.planSlug, {
      source: parsed.data.source ?? 'admin',
      grantedBy: authResult.context.userId,
      studentId,
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return toErrorResponse(error)
  }
}
