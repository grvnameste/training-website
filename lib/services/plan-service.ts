import { and, asc, desc, eq, gt, inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  courses,
  entitlements,
  plans,
  studentPlans,
} from '@/lib/db/schema'
import type { AuthContext } from '@/lib/auth/server'
import { conflict, notFound } from '@/lib/http/errors'
import { recordAudit } from './audit-service'

export type PlanSummary = {
  id: string
  slug: string
  name: string
  tagline: string | null
  description: string | null
  price: number
  currency: string
  interval: string
  features: string[]
  isFeatured: boolean
}

export type StudentPlanSummary = {
  id: string
  status: string
  source: string
  startedAt: Date
  currentPeriodEnd: Date
  cancelledAt: Date | null
  plan: PlanSummary
}

function toPlanSummary(row: typeof plans.$inferSelect): PlanSummary {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    price: Number(row.price ?? 0),
    currency: row.currency,
    interval: row.interval,
    features: row.features ?? [],
    isFeatured: row.isFeatured,
  }
}

/** Adds one billing period to a start instant. */
export function periodEndFrom(start: Date, interval: string): Date {
  const end = new Date(start)
  if (interval === 'year') end.setFullYear(end.getFullYear() + 1)
  else end.setMonth(end.getMonth() + 1)
  return end
}

export async function listPlans(): Promise<PlanSummary[]> {
  const rows = await db
    .select()
    .from(plans)
    .where(eq(plans.status, 'published'))
    .orderBy(asc(plans.sortOrder), asc(plans.name))
  return rows.map(toPlanSummary)
}

async function getPlanBySlug(slug: string) {
  const [plan] = await db
    .select()
    .from(plans)
    .where(and(eq(plans.slug, slug), eq(plans.status, 'published')))
    .limit(1)
  return plan ?? null
}

export async function hasActivePlan(studentId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: studentPlans.id })
    .from(studentPlans)
    .where(
      and(
        eq(studentPlans.studentId, studentId),
        eq(studentPlans.status, 'active'),
        gt(studentPlans.currentPeriodEnd, new Date())
      )
    )
    .limit(1)
  return Boolean(row)
}

export async function getStudentPlan(studentId: string): Promise<{
  active: StudentPlanSummary | null
  history: StudentPlanSummary[]
  planActive: boolean
}> {
  const rows = await db
    .select({ studentPlan: studentPlans, plan: plans })
    .from(studentPlans)
    .innerJoin(plans, eq(plans.id, studentPlans.planId))
    .where(eq(studentPlans.studentId, studentId))
    .orderBy(desc(studentPlans.startedAt))

  const history = rows.map(({ studentPlan, plan }) => ({
    id: studentPlan.id,
    status: studentPlan.status,
    source: studentPlan.source,
    startedAt: studentPlan.startedAt,
    currentPeriodEnd: studentPlan.currentPeriodEnd,
    cancelledAt: studentPlan.cancelledAt,
    plan: toPlanSummary(plan),
  }))

  const now = new Date()
  const active =
    history.find(
      (entry) => entry.status === 'active' && entry.currentPeriodEnd.getTime() > now.getTime()
    ) ?? null

  return { active, history, planActive: Boolean(active) }
}

/**
 * Writes one entitlement row per published course so that every existing access
 * check (learning, projects, assignments, capstone, certificates) grants plan
 * access without changes. The rows expire with the billing period, so a lapsed
 * plan stops granting access with no scheduled job.
 */
async function ensurePlanEntitlements(studentId: string, periodEnd: Date) {
  const courseRows = await db
    .select({ id: courses.id, companyId: courses.companyId })
    .from(courses)
    .where(eq(courses.status, 'published'))

  if (courseRows.length === 0) return 0

  const courseIds = courseRows.map((row) => row.id)

  await db
    .update(entitlements)
    .set({ expiresAt: periodEnd, updatedAt: new Date() })
    .where(
      and(
        eq(entitlements.studentId, studentId),
        eq(entitlements.source, 'plan'),
        eq(entitlements.status, 'active'),
        inArray(entitlements.courseId, courseIds)
      )
    )

  await db
    .insert(entitlements)
    .values(
      courseRows.map((course) => ({
        studentId,
        courseId: course.id,
        companyId: course.companyId,
        source: 'plan',
        status: 'active',
        expiresAt: periodEnd,
      }))
    )
    .onConflictDoNothing()

  return courseIds.length
}

export async function activatePlan(
  ctx: AuthContext,
  slug: string,
  options?: { source?: 'self' | 'admin' | 'org'; grantedBy?: string | null; studentId?: string }
) {
  const plan = await getPlanBySlug(slug)
  if (!plan) throw notFound('Plan not found')

  const studentId = options?.studentId ?? ctx.profile.id
  const startedAt = new Date()
  const currentPeriodEnd = periodEndFrom(startedAt, plan.interval)
  const source = options?.source ?? 'self'

  const result = await db.transaction(async (tx) => {
    await tx
      .update(studentPlans)
      .set({ status: 'expired', updatedAt: new Date() })
      .where(
        and(eq(studentPlans.studentId, studentId), eq(studentPlans.status, 'active'))
      )

    const [created] = await tx
      .insert(studentPlans)
      .values({
        studentId,
        planId: plan.id,
        status: 'active',
        source,
        grantedBy: options?.grantedBy ?? null,
        startedAt,
        currentPeriodEnd,
      })
      .returning()

    return created
  })

  const entitlementCount = await ensurePlanEntitlements(studentId, currentPeriodEnd)

  await recordAudit(ctx, {
    action: source === 'self' ? 'plan.activated' : 'plan.granted',
    resourceType: 'plan',
    resourceId: plan.id,
    metadata: {
      slug: plan.slug,
      studentId,
      source,
      currentPeriodEnd: currentPeriodEnd.toISOString(),
      entitlementCount,
    },
  })

  return {
    success: true,
    studentPlanId: result.id,
    plan: toPlanSummary(plan),
    currentPeriodEnd,
    entitlementCount,
  }
}

export async function cancelPlan(ctx: AuthContext) {
  const [active] = await db
    .select()
    .from(studentPlans)
    .where(
      and(
        eq(studentPlans.studentId, ctx.profile.id),
        eq(studentPlans.status, 'active')
      )
    )
    .limit(1)

  if (!active) throw conflict('NO_ACTIVE_PLAN', 'You do not have an active plan to cancel.')

  const [updated] = await db
    .update(studentPlans)
    .set({ status: 'cancelled', cancelledAt: new Date(), updatedAt: new Date() })
    .where(eq(studentPlans.id, active.id))
    .returning()

  await recordAudit(ctx, {
    action: 'plan.cancelled',
    resourceType: 'plan',
    resourceId: active.planId,
    metadata: {
      studentPlanId: active.id,
      accessUntil: active.currentPeriodEnd.toISOString(),
    },
  })

  return {
    success: true,
    status: updated.status,
    accessUntil: active.currentPeriodEnd,
  }
}

/** True when a plan of any status still covers the student's current period. */
export async function hasPlanAccess(studentId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: studentPlans.id })
    .from(studentPlans)
    .where(
      and(
        eq(studentPlans.studentId, studentId),
        inArray(studentPlans.status, ['active', 'cancelled']),
        gt(studentPlans.currentPeriodEnd, new Date())
      )
    )
    .limit(1)
  return Boolean(row)
}

export async function countActivePlansByPlanId() {
  return db
    .select({ planId: studentPlans.planId, total: sql<number>`count(*)::int` })
    .from(studentPlans)
    .where(eq(studentPlans.status, 'active'))
    .groupBy(studentPlans.planId)
}
