import postgres from 'postgres'

const url = process.env.DATABASE_URL

if (!url) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

const sql = postgres(url, {
  prepare: false,
  ssl: 'prefer',
  max: 1,
  onnotice: () => {},
})

// Edit prices and features here; re-running the seed updates existing rows.
const PLANS = [
  {
    slug: 'starter',
    name: 'Starter',
    tagline: 'Everything you need to begin',
    description:
      'Full access to every course and career pathway, plus certificates, for one low monthly fee.',
    price: 1499,
    interval: 'month',
    isFeatured: false,
    sortOrder: 10,
    features: [
      'Every course and career pathway',
      'Ordered pathway progression',
      'Lesson progress tracking',
      'Course certificates',
      'Cancel any time',
    ],
  },
  {
    slug: 'professional',
    name: 'Professional',
    tagline: 'For learners who want the full toolkit',
    description:
      'All-access learning with projects, assignments and capstone review so you leave with work you can show.',
    price: 2499,
    interval: 'month',
    isFeatured: true,
    sortOrder: 20,
    features: [
      'Everything in Starter',
      'Guided projects and assignments',
      'Capstone review and feedback',
      'Career pathway switching',
      'Priority support',
    ],
  },
  {
    slug: 'career',
    name: 'Career',
    tagline: 'One year, every pathway',
    description:
      'A full year of all-access learning for learners committing to a career change.',
    price: 19999,
    interval: 'year',
    isFeatured: false,
    sortOrder: 30,
    features: [
      'Everything in Professional',
      'Twelve months of all-access learning',
      'Best value per month',
      'Career pathway switching',
      'Certificate for every completed course',
    ],
  },
]

async function seed() {
  for (const plan of PLANS) {
    await sql`
      insert into plans (
        slug, name, tagline, description, price, currency, interval,
        features, all_courses, sort_order, status, is_featured, updated_at
      ) values (
        ${plan.slug}, ${plan.name}, ${plan.tagline}, ${plan.description},
        ${plan.price}, 'INR', ${plan.interval}, ${sql.json(plan.features)},
        true, ${plan.sortOrder}, 'published', ${plan.isFeatured}, now()
      )
      on conflict (slug) do update set
        name = excluded.name,
        tagline = excluded.tagline,
        description = excluded.description,
        price = excluded.price,
        interval = excluded.interval,
        features = excluded.features,
        all_courses = excluded.all_courses,
        sort_order = excluded.sort_order,
        status = excluded.status,
        is_featured = excluded.is_featured,
        updated_at = now()
    `
    console.log(`plan ready: ${plan.slug} (${plan.interval})`)
  }

  const rows = await sql`
    select slug, name, price, interval, status from plans order by sort_order
  `
  console.log(`seeded ${rows.length} plans`)
  for (const row of rows) {
    console.log(`  ${row.slug} — ${row.name} — ${row.price}/${row.interval} — ${row.status}`)
  }
}

seed()
  .then(() => sql.end())
  .catch(async (error) => {
    console.error(error)
    await sql.end()
    process.exit(1)
  })
