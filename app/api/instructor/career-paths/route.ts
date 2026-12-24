import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireRole } from '@/lib/auth/server'
import { toErrorResponse } from '@/lib/http/errors'
import { createCareerPath, updateCareerPath, getCareerPathsWithCourses } from '@/lib/services/career-path-service'

const createSchema = z.object({
  title: z.string().min(2).max(200),
  subtitle: z.string().max(300).optional(),
  description: z.string().max(1000).optional(),
  icon: z.string().optional(),
  accent: z.string().optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  estimatedMinutes: z.number().int().positive().optional(),
})

const updateSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  subtitle: z.string().max(300).optional().nullable(),
  description: z.string().max(1000).optional().nullable(),
  icon: z.string().optional(),
  accent: z.string().optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
})

export async function GET() {
  try {
    const authResult = await requireRole(['instructor', 'super_admin'])
    if (!authResult.success) return authResult.response

    const paths = await getCareerPathsWithCourses()
    return NextResponse.json({ paths })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function POST(req: Request) {
  try {
    const authResult = await requireRole(['instructor', 'super_admin'])
    if (!authResult.success) return authResult.response

    const parsed = createSchema.safeParse(await req.json())
    if (!parsed.success) throw new Error('Invalid career path: ' + parsed.error.message)

    const path = await createCareerPath(authResult.context, parsed.data)
    return NextResponse.json({ success: true, path }, { status: 201 })
  } catch (error) {
    return toErrorResponse(error)
  }
}