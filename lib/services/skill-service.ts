import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  assessmentAttempts,
  assessments,
  profiles,
  questions,
  skills,
  userSkills,
} from '@/lib/db/schema'
import { badRequest, conflict, notFound } from '@/lib/http/errors'

/** A skill can only be assessed three times, then it is locked. */
export const MAX_SKILL_ATTEMPTS = 3
/** Verified skills always require at least 70%, even if an assessment asks for less. */
export const MINIMUM_PASS_SCORE = 70

export type SkillStatus = 'not_attempted' | 'in_progress' | 'verified' | 'exhausted'

export interface SkillView {
  id: string
  skillId: string
  name: string
  slug: string
  category: string | null
  selfRating: number
  level: string
  verifiedRating: number | null
  status: SkillStatus
  attemptsUsed: number
  attemptsLeft: number
  assessmentId: string | null
  passScore: number | null
  questionCount: number | null
}

const skillColumns = {
  id: userSkills.id,
  skillId: skills.id,
  name: skills.name,
  slug: skills.slug,
  category: skills.category,
  selfRating: userSkills.selfRating,
  level: userSkills.level,
  verifiedRating: userSkills.verifiedRating,
  status: userSkills.status,
  attemptsUsed: userSkills.attemptsUsed,
  assessmentId: assessments.id,
  passScore: assessments.passScore,
  questionCount: assessments.questionCount,
}

export function slugifySkill(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const MAX_PROFILE_SKILLS = 50

/** Accepts plain names or legacy `{ name }` objects, de-duplicated by slug. */
function normaliseSkillNames(value: unknown, limit = MAX_PROFILE_SKILLS): string[] {
  if (!Array.isArray(value)) return []

  const seen = new Set<string>()
  const names: string[] = []

  for (const item of value) {
    const raw =
      typeof item === 'string'
        ? item
        : item && typeof item === 'object' && 'name' in item
          ? String((item as { name?: unknown }).name ?? '')
          : ''
    const name = raw.trim().slice(0, 60)
    const slug = slugifySkill(name)
    if (!slug || seen.has(slug)) continue

    seen.add(slug)
    names.push(name)
    if (names.length >= limit) break
  }

  return names
}

export function levelForRating(rating: number): string {
  if (rating < 40) return 'beginner'
  if (rating < 75) return 'practitioner'
  return 'expert'
}

function presentSkill(row: {
  id: string
  skillId: string
  name: string
  slug: string
  category: string | null
  selfRating: number
  level: string
  verifiedRating: number | null
  status: string
  attemptsUsed: number
  assessmentId: string | null
  passScore: number | null
  questionCount: number | null
}): SkillView {
  return {
    ...row,
    status: row.status as SkillStatus,
    attemptsLeft: Math.max(0, MAX_SKILL_ATTEMPTS - row.attemptsUsed),
  }
}

function selectStudentSkills() {
  return db
    .select(skillColumns)
    .from(userSkills)
    .innerJoin(skills, eq(skills.id, userSkills.skillId))
    .leftJoin(
      assessments,
      and(eq(assessments.skillId, skills.id), eq(assessments.active, true))
    )
}

async function ensureSkillRow(name: string) {
  const trimmed = name.trim()
  const slug = slugifySkill(trimmed)
  if (!trimmed || !slug || trimmed.length > 60) {
    throw badRequest('Enter a skill name of 1-60 characters')
  }

  const [existing] = await db.select().from(skills).where(eq(skills.slug, slug)).limit(1)
  if (existing) return existing

  await db
    .insert(skills)
    .values({ name: trimmed, slug })
    .onConflictDoNothing({ target: skills.slug })

  const [created] = await db.select().from(skills).where(eq(skills.slug, slug)).limit(1)
  if (!created) throw new Error(`Failed to create skill "${trimmed}"`)
  return created
}

async function restoreAttemptState(profileId: string, skillId: string, userSkillId: string) {
  const [assessment] = await db
    .select({ id: assessments.id })
    .from(assessments)
    .where(eq(assessments.skillId, skillId))
    .limit(1)

  if (!assessment) return null

  const submissions = await db
    .select({
      attemptNo: assessmentAttempts.attemptNo,
      percentage: assessmentAttempts.percentage,
      passed: assessmentAttempts.passed,
      submittedAt: assessmentAttempts.submittedAt,
    })
    .from(assessmentAttempts)
    .where(
      and(
        eq(assessmentAttempts.assessmentId, assessment.id),
        eq(assessmentAttempts.profileId, profileId)
      )
    )
    .orderBy(desc(assessmentAttempts.attemptNo))

  if (submissions.length === 0) return null

  const passed = submissions.find((attempt) => attempt.passed && attempt.submittedAt)
  const attemptsUsed = Math.max(...submissions.map((attempt) => attempt.attemptNo))
  const inProgress = submissions.some((attempt) => !attempt.submittedAt)
  const status: SkillStatus = passed
    ? 'verified'
    : inProgress
      ? 'in_progress'
      : attemptsUsed >= MAX_SKILL_ATTEMPTS
        ? 'exhausted'
        : 'not_attempted'

  const [row] = await db
    .update(userSkills)
    .set({
      attemptsUsed,
      status,
      ...(passed
        ? { verifiedRating: passed.percentage, verifiedAt: passed.submittedAt }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(userSkills.id, userSkillId))
    .returning()

  return row ?? null
}

async function ensureUserSkill(profileId: string, skillId: string) {
  const [existing] = await db
    .select()
    .from(userSkills)
    .where(and(eq(userSkills.profileId, profileId), eq(userSkills.skillId, skillId)))
    .limit(1)
  if (existing) return { row: existing, created: false }

  await db
    .insert(userSkills)
    .values({ profileId, skillId })
    .onConflictDoNothing({
      target: [userSkills.profileId, userSkills.skillId],
    })

  const [created] = await db
    .select()
    .from(userSkills)
    .where(and(eq(userSkills.profileId, profileId), eq(userSkills.skillId, skillId)))
    .limit(1)
  if (!created) throw new Error('Failed to add skill to profile')

  // Re-adding a removed skill must not reset its three-attempt allowance.
  const restored = await restoreAttemptState(profileId, skillId, created.id)
  return { row: restored ?? created, created: true }
}

async function applySkillNames(profileId: string, names: string[]) {
  const targetIds = new Set<string>()

  for (const name of names) {
    const skill = await ensureSkillRow(name)
    targetIds.add(skill.id)
    await ensureUserSkill(profileId, skill.id)
  }

  const existing = await db
    .select({ id: userSkills.id, skillId: userSkills.skillId, status: userSkills.status })
    .from(userSkills)
    .where(eq(userSkills.profileId, profileId))

  const removable = existing
    .filter((row) => !targetIds.has(row.skillId) && row.status !== 'verified')
    .map((row) => row.id)

  if (removable.length > 0) {
    await db
      .delete(userSkills)
      .where(and(eq(userSkills.profileId, profileId), inArray(userSkills.id, removable)))
  }
}

/**
 * Replaces the portfolio with `names`, creating catalogue entries as needed.
 * Verified skills stay because they cannot be removed, and `profiles.skills` is
 * rewritten from `user_skills` so both views of the portfolio always agree.
 */
export async function replaceStudentSkills(
  profileId: string,
  value: unknown[]
): Promise<SkillView[]> {
  await applySkillNames(profileId, normaliseSkillNames(value))
  await syncProfileSkillJson(profileId)
  return listStudentSkills(profileId)
}

/**
 * Imports portfolios created before `user_skills` existed. Only runs while the
 * portfolio is empty, so a deliberately cleared one is not resurrected.
 */
async function promoteProfileSkillJson(profileId: string): Promise<boolean> {
  const [profile] = await db
    .select({ skills: profiles.skills })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1)

  const names = normaliseSkillNames(profile?.skills)
  if (names.length === 0) return false

  await applySkillNames(profileId, names)
  await syncProfileSkillJson(profileId)
  return true
}

/**
 * Mirrors the normalised skill list back into `profiles.skills` so the quiz
 * matcher and onboarding recommendations keep reading the same names.
 */
export async function syncProfileSkillJson(profileId: string) {
  const rows = await db
    .select({ name: skills.name })
    .from(userSkills)
    .innerJoin(skills, eq(skills.id, userSkills.skillId))
    .where(eq(userSkills.profileId, profileId))
    .orderBy(asc(userSkills.createdAt))

  await db
    .update(profiles)
    .set({ skills: rows.map((row) => row.name), updatedAt: new Date() })
    .where(eq(profiles.id, profileId))
}

/**
 * Every skill read (portfolio, assessment, attempt) starts here so a portfolio
 * saved as legacy `profiles.skills` JSON is promoted even when the student
 * lands straight on an assessment URL.
 */
async function ensurePortfolio(profileId: string): Promise<void> {
  const [existing] = await db
    .select({ id: userSkills.id })
    .from(userSkills)
    .where(eq(userSkills.profileId, profileId))
    .limit(1)

  if (!existing) await promoteProfileSkillJson(profileId)
}

export async function listStudentSkills(profileId: string): Promise<SkillView[]> {
  const load = () =>
    selectStudentSkills()
      .where(eq(userSkills.profileId, profileId))
      .orderBy(asc(userSkills.createdAt))

  let rows = await load()
  if (rows.length === 0 && (await promoteProfileSkillJson(profileId))) {
    rows = await load()
  }

  return rows.map(presentSkill)
}

export async function getStudentSkill(profileId: string, id: string): Promise<SkillView> {
  const [row] = await selectStudentSkills()
    .where(and(eq(userSkills.profileId, profileId), eq(userSkills.id, id)))
    .limit(1)

  if (!row) throw notFound('Skill not found')
  return presentSkill(row)
}

export async function addStudentSkill(
  profileId: string,
  input: { name: string; selfRating?: number }
): Promise<SkillView> {
  const skill = await ensureSkillRow(input.name)
  const { row, created } = await ensureUserSkill(profileId, skill.id)

  if (!created) {
    throw conflict('SKILL_ALREADY_ADDED', `${skill.name} is already in your portfolio`)
  }

  if (typeof input.selfRating === 'number') {
    await db
      .update(userSkills)
      .set({
        selfRating: input.selfRating,
        level: levelForRating(input.selfRating),
        updatedAt: new Date(),
      })
      .where(eq(userSkills.id, row.id))
  }

  await syncProfileSkillJson(profileId)
  return getStudentSkill(profileId, row.id)
}

export async function updateStudentSkill(
  profileId: string,
  input: { id: string; selfRating: number }
): Promise<SkillView> {
  const [existing] = await db
    .select({ id: userSkills.id })
    .from(userSkills)
    .where(and(eq(userSkills.profileId, profileId), eq(userSkills.id, input.id)))
    .limit(1)

  if (!existing) throw notFound('Skill not found')

  await db
    .update(userSkills)
    .set({
      selfRating: input.selfRating,
      level: levelForRating(input.selfRating),
      updatedAt: new Date(),
    })
    .where(and(eq(userSkills.profileId, profileId), eq(userSkills.id, input.id)))

  return getStudentSkill(profileId, input.id)
}

export async function removeStudentSkill(profileId: string, id: string): Promise<void> {
  const [existing] = await db
    .select({ id: userSkills.id, status: userSkills.status, name: skills.name })
    .from(userSkills)
    .innerJoin(skills, eq(skills.id, userSkills.skillId))
    .where(and(eq(userSkills.profileId, profileId), eq(userSkills.id, id)))
    .limit(1)

  if (!existing) throw notFound('Skill not found')
  if (existing.status === 'verified') {
    throw conflict(
      'SKILL_VERIFIED',
      `${existing.name} is verified and cannot be removed from your portfolio`
    )
  }

  await db
    .delete(userSkills)
    .where(and(eq(userSkills.profileId, profileId), eq(userSkills.id, id)))

  await syncProfileSkillJson(profileId)
}

async function loadActiveAssessment(assessmentId: string) {
  const [row] = await db
    .select({
      id: assessments.id,
      title: assessments.title,
      passScore: assessments.passScore,
      questionCount: assessments.questionCount,
      timeLimitMinutes: assessments.timeLimitMinutes,
      skillId: assessments.skillId,
      skillName: skills.name,
    })
    .from(assessments)
    .innerJoin(skills, eq(skills.id, assessments.skillId))
    .where(and(eq(assessments.id, assessmentId), eq(assessments.active, true)))
    .limit(1)

  if (!row) throw notFound('Assessment not found')
  return row
}

async function loadQuestionBank(skillId: string) {
  return db
    .select({
      id: questions.id,
      prompt: questions.prompt,
      options: questions.options,
      correctIndex: questions.correctIndex,
      explanation: questions.explanation,
      topic: questions.topic,
    })
    .from(questions)
    .where(and(eq(questions.skillId, skillId), eq(questions.active, true)))
    .orderBy(asc(questions.id))
}

function attemptQuestions<T>(bank: T[], questionCount: number) {
  return bank.slice(0, Math.max(1, Math.min(questionCount, bank.length)))
}

export interface AssessmentAttemptView {
  id: string
  attemptNo: number
  score: number
  totalQuestions: number
  percentage: number
  passed: boolean
  startedAt: Date
  submittedAt: Date | null
}

function presentAttempt(row: {
  id: string
  attemptNo: number
  score: number
  totalQuestions: number
  percentage: number
  passed: boolean
  startedAt: Date
  submittedAt: Date | null
}): AssessmentAttemptView {
  return {
    id: row.id,
    attemptNo: row.attemptNo,
    score: row.score,
    totalQuestions: row.totalQuestions,
    percentage: row.percentage,
    passed: row.passed,
    startedAt: row.startedAt,
    submittedAt: row.submittedAt,
  }
}

export async function getAssessmentForStudent(profileId: string, assessmentId: string) {
  const assessment = await loadActiveAssessment(assessmentId)
  await ensurePortfolio(profileId)

  const [skillRow] = await selectStudentSkills()
    .where(and(eq(userSkills.profileId, profileId), eq(userSkills.skillId, assessment.skillId)))
    .limit(1)

  const attempts = await db
    .select()
    .from(assessmentAttempts)
    .where(
      and(
        eq(assessmentAttempts.assessmentId, assessmentId),
        eq(assessmentAttempts.profileId, profileId)
      )
    )
    .orderBy(asc(assessmentAttempts.attemptNo))

  const bank = await loadQuestionBank(assessment.skillId)
  const openAttempt = attempts.find((attempt) => !attempt.submittedAt) ?? null
  const chosen = attemptQuestions(bank, assessment.questionCount)

  return {
    assessment: {
      id: assessment.id,
      title: assessment.title,
      passScore: Math.max(MINIMUM_PASS_SCORE, assessment.passScore),
      questionCount: chosen.length,
      timeLimitMinutes: assessment.timeLimitMinutes,
      skillName: assessment.skillName,
    },
    skill: skillRow ? presentSkill(skillRow) : null,
    attempt: openAttempt ? presentAttempt(openAttempt) : null,
    attempts: attempts.map(presentAttempt),
    maxAttempts: MAX_SKILL_ATTEMPTS,
    questions: openAttempt
      ? chosen.map((question) => ({
          id: question.id,
          prompt: question.prompt,
          options: question.options,
          topic: question.topic,
        }))
      : [],
  }
}

export async function startAssessmentAttempt(profileId: string, assessmentId: string) {
  const assessment = await loadActiveAssessment(assessmentId)
  // Promote first: adding one skill would otherwise overwrite the legacy list.
  await ensurePortfolio(profileId)

  const { row: userSkill, created: added } = await ensureUserSkill(
    profileId,
    assessment.skillId
  )
  if (added) await syncProfileSkillJson(profileId)

  if (userSkill.status === 'verified') {
    throw conflict('SKILL_ALREADY_VERIFIED', `${assessment.skillName} is already verified`)
  }
  if (userSkill.attemptsUsed >= MAX_SKILL_ATTEMPTS) {
    throw conflict(
      'ATTEMPTS_EXHAUSTED',
      `You have used all ${MAX_SKILL_ATTEMPTS} attempts for ${assessment.skillName}`
    )
  }

  const bank = await loadQuestionBank(assessment.skillId)
  if (bank.length === 0) {
    throw conflict('ASSESSMENT_EMPTY', 'This assessment has no questions yet')
  }

  const [openAttempt] = await db
    .select()
    .from(assessmentAttempts)
    .where(
      and(
        eq(assessmentAttempts.assessmentId, assessmentId),
        eq(assessmentAttempts.profileId, profileId),
        sql`${assessmentAttempts.submittedAt} is null`
      )
    )
    .limit(1)

  if (openAttempt) {
    return { attempt: presentAttempt(openAttempt), resumed: true }
  }

  const attemptNo = userSkill.attemptsUsed + 1
  const [created] = await db
    .insert(assessmentAttempts)
    .values({
      assessmentId,
      profileId,
      attemptNo,
      totalQuestions: attemptQuestions(bank, assessment.questionCount).length,
    })
    .returning()

  await db
    .update(userSkills)
    .set({ status: 'in_progress', updatedAt: new Date() })
    .where(eq(userSkills.id, userSkill.id))

  return { attempt: presentAttempt(created), resumed: false }
}

export async function submitAssessmentAttempt(
  profileId: string,
  assessmentId: string,
  answers: Record<string, number>
) {
  const assessment = await loadActiveAssessment(assessmentId)
  await ensurePortfolio(profileId)

  const { row: userSkill, created: added } = await ensureUserSkill(
    profileId,
    assessment.skillId
  )
  if (added) await syncProfileSkillJson(profileId)

  const [openAttempt] = await db
    .select()
    .from(assessmentAttempts)
    .where(
      and(
        eq(assessmentAttempts.assessmentId, assessmentId),
        eq(assessmentAttempts.profileId, profileId),
        sql`${assessmentAttempts.submittedAt} is null`
      )
    )
    .limit(1)

  if (!openAttempt) {
    throw conflict('NO_ACTIVE_ATTEMPT', 'Start a new attempt before submitting answers')
  }

  const bank = await loadQuestionBank(assessment.skillId)
  const chosen = attemptQuestions(bank, assessment.questionCount)
  if (chosen.length === 0) {
    throw conflict('ASSESSMENT_EMPTY', 'This assessment has no questions yet')
  }

  const picked: Record<string, number> = {}
  let score = 0
  for (const question of chosen) {
    const answer = answers[question.id]
    if (typeof answer === 'number' && Number.isInteger(answer)) {
      picked[question.id] = answer
      if (answer === question.correctIndex) score += 1
    }
  }

  const totalQuestions = chosen.length
  const percentage = Math.round((score / totalQuestions) * 100)
  const passScore = Math.max(MINIMUM_PASS_SCORE, assessment.passScore)
  const passed = percentage >= passScore

  const nextStatus: SkillStatus = passed
    ? 'verified'
    : openAttempt.attemptNo >= MAX_SKILL_ATTEMPTS
      ? 'exhausted'
      : 'not_attempted'

  const [submitted] = await db.transaction(async (tx) => {
    const [attempt] = await tx
      .update(assessmentAttempts)
      .set({
        answers: picked,
        score,
        totalQuestions,
        percentage,
        passed,
        submittedAt: new Date(),
      })
      .where(eq(assessmentAttempts.id, openAttempt.id))
      .returning()

    await tx
      .update(userSkills)
      .set({
        attemptsUsed: sql`greatest(${userSkills.attemptsUsed}, ${openAttempt.attemptNo})`,
        status: nextStatus,
        verifiedRating: passed ? percentage : userSkill.verifiedRating,
        verifiedAt: passed ? new Date() : userSkill.verifiedAt,
        updatedAt: new Date(),
      })
      .where(eq(userSkills.id, userSkill.id))

    return [attempt]
  })

  return {
    attempt: presentAttempt(submitted),
    passed,
    passScore,
    skill: await getStudentSkill(profileId, userSkill.id),
    review: chosen.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      options: question.options,
      selectedIndex: picked[question.id] ?? null,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      topic: question.topic,
      correct: picked[question.id] === question.correctIndex,
    })),
  }
}
