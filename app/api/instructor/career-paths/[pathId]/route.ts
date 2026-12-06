import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireRole } from '@/lib/auth/server'
import { toErrorResponse } from '@/lib/http/errors'
import { db } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { careerPaths, careerPathCourses, courses } from '@/lib/db/schema'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ pathId: string }> }
) {
  try {
    const authResult = await requireRole(['instructor', 'super_admin'])
    if (!authResult.success) return authResult.response

    const { pathId } = await params
    const [path] = await db
      .select({
        id: careerPaths.id,
        slug: careerPaths.slug,
        title: careerPaths.title,
        subtitle: careerPaths.subtitle,
        description: careerPaths.description,
        icon: careerPaths.icon,
        accent: careerPaths.accent,
        level: careerPaths.level,
        estimatedMinutes: careerPaths.estimatedMinutes,
        sortOrder: careerPaths.sortOrder,
        status: careerPaths.status,
      })
      .from(careerPaths)
      .where(eq(careerPaths.id, pathId))
      .limit(1)

    if (!path) throw new Error('Career path not found')

    return NextResponse.json({ path })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ pathId: string }> }
) {
  try {
    const authResult = await requireRole(['instructor', 'super_admin'])
    if (!authResult.success) return authResult.response

    const { pathId } = await params
    const parsed = await req.json()

    const [updated] = await db
      .update(careerPaths)
      .set({
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.subtitle !== undefined ? { subtitle: parsed.subtitle } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.icon !== undefined ? { icon: parsed.icon } : {}),
        ...(parsed.accent !== undefined ? { accent: parsed.accent } : {}),
        ...(parsed.level !== undefined ? { level: parsed.level } : {}),
        updatedAt: new Date(),
      })
      .where(eq(careerPaths.id, pathId))
      .returning()

    if (!updated) throw new Error('Career path not found')

    return NextResponse.json({ success: true, path: updated })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ pathId: string }> }
) {
  try {
    const authResult = await requireRole(['instructor', 'super_admin'])
    if (!authResult.success) return authResult.response

    const { pathId } = await params
    const [deleted] = await db
      .delete(careerPaths)
      .where(eq(careerPaths.id, pathId))
      .returning()

    if (!deleted) throw new Error('Career path not found')

    // Also remove all course associations for this path
    await db
      .delete(careerPathCourses)
      .where(eq(careerPathCourses.pathId, pathId))

    return NextResponse.json({ success: true })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ pathId: string }> }
) {
  try {
    const authResult = await requireRole(['instructor', 'super_admin'])
    if (!authResult.success) return authResult.response

    const { pathId } = await params
    const parsed = await req.json()

    const [course] = await db
      .select({ id: courses.id, title: courses.title })
      .from(courses)
      .where(eq(courses.id, parsed.courseId))
      .limit(1)

    if (!course) throw new Error('Course not found')

    await db
      .insert(careerPathCourses)
      .values({
        pathId,
        courseId: parsed.courseId,
        position: parsed.position ?? 0,
      })

    return NextResponse.json({ success: true })
  } catch (error) {
    return toErrorResponse(error)
  }
}