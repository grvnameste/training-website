import postgres from 'postgres'
import { fileURLToPath, pathToFileURL } from 'node:url'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

const quizModuleUrl = pathToFileURL(
  fileURLToPath(new URL('../lib/quiz/quizData.ts', import.meta.url))
).href
const { QUIZ_METADATA, QUIZ_QUESTIONS } = await import(quizModuleUrl)

// Each quiz becomes the question bank for the skill it primarily teaches.
const MAPPING = [
  { quizId: 'q1', name: 'JavaScript', category: 'language' },
  { quizId: 'q2', name: 'React', category: 'framework' },
  { quizId: 'q3', name: 'TypeScript', category: 'language' },
  { quizId: 'q4', name: 'Node.js', category: 'runtime' },
  { quizId: 'q5', name: 'Appium', category: 'testing' },
]

const QUESTION_COUNT = 10

const slugify = (name) =>
  name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const sql = postgres(url, { prepare: false, ssl: 'prefer', max: 1 })

try {
  for (const mapping of MAPPING) {
    const meta = QUIZ_METADATA[mapping.quizId]
    const bank = QUIZ_QUESTIONS[mapping.quizId] ?? []
    if (!meta) throw new Error(`Missing quiz metadata for ${mapping.quizId}`)
    if (bank.length === 0) throw new Error(`Missing quiz questions for ${mapping.quizId}`)

    const slug = slugify(mapping.name)
    const [skill] = await sql`
      insert into skills (name, slug, category)
      values (${mapping.name}, ${slug}, ${mapping.category})
      on conflict (slug) do update
        set name = excluded.name,
            category = excluded.category
      returning id
    `

    await sql`delete from questions where skill_id = ${skill.id}`
    for (const question of bank) {
      await sql`
        insert into questions (
          skill_id, prompt, options, correct_index, explanation, topic, difficulty, active
        ) values (
          ${skill.id},
          ${question.question},
          ${JSON.stringify(question.options)}::jsonb,
          ${question.correctIndex},
          ${question.explanation ?? null},
          ${question.topic ?? null},
          ${meta.difficulty === 'Easy' ? 'easy' : meta.difficulty === 'Hard' ? 'hard' : 'medium'},
          true
        )
      `
    }

    const passScore = Math.min(100, Math.max(70, meta.estimatedPassPct ?? 70))
    const questionCount = Math.min(QUESTION_COUNT, bank.length)

    await sql`
      insert into assessments (skill_id, title, pass_score, question_count, active)
      values (${skill.id}, ${`${mapping.name} Verified Assessment`}, ${passScore}, ${questionCount}, true)
      on conflict (skill_id) do update
        set title = excluded.title,
            pass_score = excluded.pass_score,
            question_count = excluded.question_count,
            active = true,
            updated_at = now()
    `

    console.log(
      `${mapping.name}: ${bank.length} questions seeded, assessment uses ${questionCount}, pass ${passScore}%`
    )
  }

  console.log('Skill assessment seed complete')
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await sql.end()
}
