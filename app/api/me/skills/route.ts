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
  addStudentSkill,
  listStudentSkills,
  removeStudentSkill,
  updateStudentSkill,
} from '@/lib/services/skill-service'

const addSchema = z.object({
  name: z.string().trim().min(1).max(60),
  selfRating: z.number().int().min(0).max(100).optional(),
})

const updateSchema = z.object({
  id: z.string().uuid(),
  selfRating: z.number().int().min(0).max(100),
})

const idSchema = z.string().uuid()

function privateJson(body: unknown, init?: ResponseInit) {
  const response = NextResponse.json(body, init)
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export async function GET() {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const skills = await listStudentSkills(authResult.context.profile.id)
    return privateJson({ skills })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req)
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response
    const ctx = authResult.context

    const parsed = addSchema.safeParse(await parseJson(req))
    if (!parsed.success) {
      throw badRequest('Invalid skill', parsed.error.flatten())
    }

    const skill = await addStudentSkill(ctx.profile.id, parsed.data)
    await recordAudit(ctx, {
      action: 'skill.add',
      resourceType: 'user_skill',
      resourceId: skill.id,
      metadata: { name: skill.name },
      ip: getClientIp(req),
      userAgent: getUserAgent(req),
    })

    return privateJson({ success: true, skill }, { status: 201 })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req)
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response
    const ctx = authResult.context

    const parsed = updateSchema.safeParse(await parseJson(req))
    if (!parsed.success) {
      throw badRequest('Invalid skill rating', parsed.error.flatten())
    }

    const skill = await updateStudentSkill(ctx.profile.id, parsed.data)
    await recordAudit(ctx, {
      action: 'skill.rate',
      resourceType: 'user_skill',
      resourceId: skill.id,
      metadata: { selfRating: skill.selfRating, level: skill.level },
      ip: getClientIp(req),
      userAgent: getUserAgent(req),
    })

    return privateJson({ success: true, skill })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req)
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response
    const ctx = authResult.context

    const id = idSchema.safeParse(new URL(req.url).searchParams.get('id'))
    if (!id.success) throw badRequest('A valid skill id is required')

    await removeStudentSkill(ctx.profile.id, id.data)
    await recordAudit(ctx, {
      action: 'skill.remove',
      resourceType: 'user_skill',
      resourceId: id.data,
      ip: getClientIp(req),
      userAgent: getUserAgent(req),
    })

    return privateJson({ success: true })
  } catch (error) {
    return toErrorResponse(error)
  }
}
