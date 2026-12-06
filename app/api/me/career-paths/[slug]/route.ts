import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/server'
import { notFound, toErrorResponse } from '@/lib/http/errors'
import { db } from '@/lib/db'
import { careerPaths, careerPathCourses, courses } from '@/lib/db/schema'
import { and, asc, eq } from 'drizzle-orm'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) return authResult.response

    const { slug } = await params

    // Direct database query for career path by slug
    const [path] = await db
      .select({
        id: careerPaths.id,
        slug: careerPaths.slug,
        title: careerPaths.title,
        subtitle: careerPaths.subtitle,
        summary: careerPaths.summary,
        description: careerPaths.description,
        icon: careerPaths.icon,
        accent: careerPaths.accent,
        level: careerPaths.level,
        estimatedMinutes: careerPaths.estimatedMinutes,
        sortOrder: careerPaths.sortOrder,
        status: careerPaths.status,
      })
      .from(careerPaths)
      .where(and(eq(careerPaths.slug, slug), eq(careerPaths.status, 'published')))
      .limit(1)

    if (!path) throw notFound('Career pathway not found')

    // Get courses for this path
    const courseRows = await db
      .select({
        courseId: courses.id,
        courseTitle: courses.title,
        courseSubtitle: courses.subtitle,
        courseDescription: courses.description,
        courseThumbnailUrl: courses.thumbnailUrl,
        coursePrice: courses.price,
        courseLevel: courses.level,
        courseEstimatedMinutes: courses.estimatedMinutes,
        courseOutcomes: courses.outcomes,
        coursePrerequisites: courses.prerequisites,
        courseTags: courses.tags,
        position: careerPathCourses.position,
      })
      .from(careerPathCourses)
      .innerJoin(courses, eq(courses.id, careerPathCourses.courseId))
      .where(eq(careerPathCourses.pathId, path.id))
      .orderBy(asc(careerPathCourses.position))

    const enrolledCourses = courseRows.map((row) => ({
      id: row.courseId,
      title: row.courseTitle,
      subtitle: row.courseSubtitle,
      description: row.courseDescription,
      thumbnailUrl: row.courseThumbnailUrl,
      price: row.coursePrice,
      level: row.courseLevel,
      estimatedMinutes: row.courseEstimatedMinutes,
      outcomes: row.courseOutcomes,
      prerequisites: row.coursePrerequisites,
      tags: row.courseTags,
      position: row.position,
    }))

    return NextResponse.json({
      path: {
        id: path.id,
        slug: path.slug,
        title: path.title,
        subtitle: path.subtitle,
        summary: path.summary,
        description: path.description,
        icon: path.icon,
        accent: path.accent,
        level: path.level,
        estimatedMinutes: path.estimatedMinutes,
        sortOrder: path.sortOrder,
        status: path.status,
      },
      courses: enrolledCourses,
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}