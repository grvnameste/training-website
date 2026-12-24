import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  careerPaths,
  careerPathCourses,
  courses,
  entitlements,
  plans,
} from '@/lib/db/schema'
import type { AuthContext } from '@/lib/auth/server'
import { notFound, conflict } from '@/lib/http/errors'

export interface CreateCareerPathInput {
  title: string
  subtitle?: string | null
  description?: string | null
  icon?: string | null
  accent?: string | null
  level?: string | null
  estimatedMinutes?: number | null
}

export interface CreateCareerPathCourseInput {
  courseId: string
  position: number
}

export interface UpdateCareerPathInput {
  title?: string
  subtitle?: string | null
  description?: string | null
  icon?: string | null
  accent?: string | null
  level?: string | null
}

export interface UpdateCareerPathCourseInput {
  position?: number
}

/**
 * Creates a new career path. Admin/instructor can create paths that courses
 * can be assigned to. One course can belong to multiple career paths.
 */
export async function createCareerPath(
  ctx: AuthContext,
  input: CreateCareerPathInput
) {
  const [path] = await db
    .insert(careerPaths)
    .values({
      slug: input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      title: input.title,
      subtitle: input.subtitle,
      description: input.description,
      icon: input.icon ?? 'monitor-cog',
      accent: input.accent ?? 'teal',
      level: input.level ?? 'beginner',
      estimatedMinutes: input.estimatedMinutes ?? 0,
      status: 'published',
    })
    .returning()

  return path
}

/**
 * Updates an existing career path.
 */
export async function updateCareerPath(
  pathId: string,
  input: UpdateCareerPathInput
) {
  const updateData: Record<string, any> = {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.subtitle !== undefined ? { subtitle: input.subtitle } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.icon !== undefined ? { icon: input.icon } : {}),
    ...(input.accent !== undefined ? { accent: input.accent } : {}),
    ...(input.level !== undefined ? { level: input.level } : {}),
    updatedAt: new Date(),
  }

  const [updated] = await db
    .update(careerPaths)
    .set(updateData)
    .where(eq(careerPaths.id, pathId))
    .returning()

  if (!updated) throw notFound('Career path not found')

  return updated
}

/**
 * Deletes a career path.
 * Note: This will also remove the associations in careerPathCourses,
 * but the courses themselves remain.
 */
export async function deleteCareerPath(pathId: string) {
  const [deleted] = await db
    .delete(careerPaths)
    .where(eq(careerPaths.id, pathId))
    .returning()

  if (!deleted) throw notFound('Career path not found')

  // Also remove all course associations for this path
  await db
    .delete(careerPathCourses)
    .where(eq(careerPathCourses.pathId, pathId))

  return deleted
}

/**
 * Associates a course with a career path at a specific position.
 * One course can belong to multiple career paths, each with its own position.
 */
export async function addCourseToPath(
  ctx: AuthContext,
  pathId: string,
  input: CreateCareerPathCourseInput
) {
  // Verify the path exists
  const [path] = await db
    .select({ id: careerPaths.id })
    .from(careerPaths)
    .where(eq(careerPaths.id, pathId))
    .limit(1)

  if (!path) throw notFound('Career path not found')

  // Verify the course exists
  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, input.courseId))
    .limit(1)

  if (!course) throw notFound('Course not found')

  // Check if this course is already assigned to this path
  const [existing] = await db
    .select({ id: careerPathCourses.id })
    .from(careerPathCourses)
    .where(
      and(
        eq(careerPathCourses.pathId, pathId),
        eq(careerPathCourses.courseId, input.courseId)
      )
    )
    .limit(1)

  if (existing) {
    // Update existing assignment position
    await db
      .update(careerPathCourses)
      .set({ position: input.position })
      .where(eq(careerPathCourses.id, existing.id))
    return existing
  }

  // Create new assignment
  const [assignment] = await db
    .insert(careerPathCourses)
    .values({
      pathId,
      courseId: input.courseId,
      position: input.position,
    })
    .returning()

  return assignment
}

/**
 * Removes a course from a career path.
 */
export async function removeCourseFromPath(
  pathId: string,
  courseId: string
) {
  const [deleted] = await db
    .delete(careerPathCourses)
    .where(
      and(
        eq(careerPathCourses.pathId, pathId),
        eq(careerPathCourses.courseId, courseId)
      )
    )
    .returning()

  if (!deleted) throw notFound('Course not found in this career path')

  return deleted
}

/**
 * Reorders courses within a career path.
 * The positions are updated to match the new order.
 */
export async function assertCareerPathCourseUnlocked(
  profileId: string,
  pathId: string,
  courseId: string
) {
  const [path] = await db
    .select({ id: careerPaths.id })
    .from(careerPaths)
    .where(eq(careerPaths.id, pathId))
    .limit(1)

  if (!path) {
    return { unlocked: false, reason: 'not_found' }
  }

  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1)

  if (!course) {
    return { unlocked: false, reason: 'course_not_found' }
  }

  // Check if course is already unlocked via entitlements
  const [entitlement] = await db
    .select()
    .from(entitlements)
    .where(
      and(
        eq(entitlements.studentId, profileId),
        eq(entitlements.courseId, courseId)
      )
    )
    .limit(1)

  if (entitlement) {
    return { unlocked: true }
  }

  // Check if course is in a free course path (no plan required)
  const [pathWithCourses] = await db
    .select({ id: careerPaths.id, sortOrder: careerPaths.sortOrder })
    .from(careerPaths)
    .where(eq(careerPaths.id, pathId))
    .limit(1)

  if (pathWithCourses.sortOrder === undefined || pathWithCourses.sortOrder === null) {
    return { unlocked: true }
  }

  // Check for plan requirement - path has sortOrder, may require plan
  const [plan] = await db
    .select({ id: plans.id })
    .from(plans)
    .where(
      and(
        eq(plans.name, 'Free'),
        eq(plans.status, 'published')
      )
    )
    .limit(1)

  if (plan) {
    return { unlocked: true }
  }

  return { unlocked: false, reason: 'plan_required' }
}

export async function reorderCoursesInPath(
  pathId: string,
  courseIds: string[]
) {
  // Verify path exists
  const [path] = await db
    .select({ id: careerPaths.id })
    .from(careerPaths)
    .where(eq(careerPaths.id, pathId))
    .limit(1)

  if (!path) throw notFound('Career path not found')

  // Update positions in transaction
  await db.transaction(async (tx) => {
    for (let index = 0; index < courseIds.length; index++) {
      await tx
        .update(careerPathCourses)
        .set({ position: index })
        .where(
          and(
            eq(careerPathCourses.pathId, pathId),
            eq(careerPathCourses.courseId, courseIds[index])
          )
        )
    }
  })

  return true
}

/**
 * Gets all career paths with their assigned courses, ordered by position.
 */
export async function selectCareerPath(
  profileId: string,
  slug: string
) {
  const [path] = await db
    .select({ id: careerPaths.id, slug: careerPaths.slug, sortOrder: careerPaths.sortOrder })
    .from(careerPaths)
    .where(eq(careerPaths.slug, slug))
    .limit(1)

  if (!path) return null

  const courses = await getCareerPathsWithCourses()
    .then((paths) => paths.find((p) => p.id === path.id))

  if (!courses) return null

  return {
    id: path.id,
    slug: path.slug,
    title: courses.title,
    courses: courses.courses,
    unlocked: await assertCareerPathCourseUnlocked(profileId, path.id, courses.courses[0]?.id ?? ''),
  }
}

export async function getCareerPathsWithCourses() {
  const pathRows = await db
    .select({
      pathId: careerPaths.id,
      pathSlug: careerPaths.slug,
      pathTitle: careerPaths.title,
      pathSubtitle: careerPaths.subtitle,
      pathDescription: careerPaths.description,
      pathIcon: careerPaths.icon,
      pathAccent: careerPaths.accent,
      pathLevel: careerPaths.level,
      pathEstimatedMinutes: careerPaths.estimatedMinutes,
      pathStatus: careerPaths.status,
      pathSortOrder: careerPaths.sortOrder,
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
      careerPathPosition: careerPathCourses.position,
    })
    .from(careerPaths)
    .leftJoin(careerPathCourses, eq(careerPaths.id, careerPathCourses.pathId))
    .leftJoin(courses, eq(courses.id, careerPathCourses.courseId))
    .orderBy(asc(careerPaths.sortOrder), asc(careerPathCourses.position))

  // Group by path
  const pathsMap = new Map<string, any>()

  for (const row of pathRows) {
    const pathId = row.pathId

    if (!pathsMap.has(pathId)) {
      pathsMap.set(pathId, {
        id: pathId,
        slug: row.pathSlug,
        title: row.pathTitle,
        subtitle: row.pathSubtitle,
        description: row.pathDescription,
        icon: row.pathIcon,
        accent: row.pathAccent,
        level: row.pathLevel,
        estimatedMinutes: row.pathEstimatedMinutes,
        sortOrder: row.pathSortOrder,
        courses: [],
        status: row.pathStatus,
      })
    }

    const path = pathsMap.get(pathId)!

    if (row.courseId) {
      path.courses.push({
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
        position: row.careerPathPosition,
      })
    }
  }

  return Array.from(pathsMap.values())
}

/**
 * Gets a single career path with its courses in order.
 */
export async function getCareerPathWithCourses(pathId: string) {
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
    .where(eq(careerPaths.id, pathId))
    .limit(1)

  if (!path) return null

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
    .where(eq(careerPathCourses.pathId, pathId))
    .orderBy(asc(careerPathCourses.position))

  return {
    ...path,
    courses: courseRows.map((row) => ({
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
    })),
  }
}