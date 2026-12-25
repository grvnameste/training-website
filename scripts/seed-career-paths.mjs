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

const COURSE_LIBRARY = [
  {
    title: 'Frontend Foundations: HTML, CSS & JavaScript',
    subtitle: 'Build your first accessible, responsive interfaces',
    description:
      'Learn how the browser turns markup, styles and scripts into the pages people use every day. You will build layouts from scratch and connect them to live data.',
    level: 'beginner',
    tags: ['frontend', 'html', 'css', 'javascript'],
    outcomes: [
      'Structure pages with semantic HTML',
      'Build responsive layouts with Flexbox and Grid',
      'Handle user input and fetch data with JavaScript',
    ],
    whatYouBuild: 'A responsive, interactive web page driven by API data',
    sections: [
      {
        title: 'Structure with HTML',
        lessons: [
          'How a web page is structured',
          'Semantic HTML and accessibility basics',
          'Forms and user input',
        ],
      },
      {
        title: 'Style with CSS',
        lessons: [
          'The box model and layout',
          'Flexbox and CSS Grid',
          'Responsive design and media queries',
        ],
      },
      {
        title: 'Bring it to life with JavaScript',
        lessons: [
          'Variables, functions and the DOM',
          'Handling events and user input',
          'Fetching data from an API',
        ],
      },
    ],
  },
  {
    title: 'Frontend Performance & Accessibility',
    subtitle: 'Ship interfaces that are fast and usable for everyone',
    description:
      'Performance and accessibility are part of the job, not a final polish pass. This course covers measurable Core Web Vitals, keyboard and screen-reader support, and the checks to run before a release.',
    level: 'intermediate',
    tags: ['frontend', 'accessibility', 'performance', 'web vitals'],
    outcomes: [
      'Audit a page for keyboard and screen-reader access',
      'Measure and improve Core Web Vitals',
      'Set a performance budget for releases',
    ],
    whatYouBuild: 'An accessibility and performance audit of a real page',
    sections: [
      {
        title: 'Accessible by default',
        lessons: [
          'Semantic structure and landmarks',
          'Keyboard navigation and focus order',
          'Colour contrast and readable text',
        ],
      },
      {
        title: 'Fast by default',
        lessons: [
          'Measuring Core Web Vitals',
          'Images, fonts and loading strategy',
          'Code splitting and caching',
        ],
      },
      {
        title: 'Ship with confidence',
        lessons: [
          'Testing accessibility with tooling',
          'Cross-browser and device checks',
          'Performance budgets for releases',
        ],
      },
    ],
  },
  {
    title: 'Backend Foundations: Node.js & REST APIs',
    subtitle: 'Build the services that power modern applications',
    description:
      'Understand what happens between a request and a response. You will build a REST API in Node.js, validate input, add authentication and test every endpoint before it ships.',
    level: 'beginner',
    tags: ['backend', 'nodejs', 'api', 'rest'],
    outcomes: [
      'Explain the request lifecycle end to end',
      'Build and structure a REST API',
      'Secure endpoints and test them',
    ],
    whatYouBuild: 'A tested REST API with token authentication',
    sections: [
      {
        title: 'How the backend works',
        lessons: [
          'Client, server and the request lifecycle',
          'HTTP methods, status codes and JSON',
          'Setting up a Node.js project',
        ],
      },
      {
        title: 'Building the API',
        lessons: [
          'Routing requests',
          'Validating incoming data',
          'Controllers, services and clean structure',
        ],
      },
      {
        title: 'Security and reliability',
        lessons: [
          'Token-based authentication',
          'Error handling and logging',
          'Testing endpoints before shipping',
        ],
      },
    ],
  },
  {
    title: 'Databases & SQL for Backend Developers',
    subtitle: 'Model data once and query it well',
    description:
      'Most backend problems are data problems. This course covers schema design, joins and aggregates, then the indexing and transaction knowledge that keeps queries fast under load.',
    level: 'intermediate',
    tags: ['backend', 'database', 'sql', 'postgresql'],
    outcomes: [
      'Design a normalised schema for an application',
      'Write joins, aggregates and reporting queries',
      'Use indexes and transactions correctly',
    ],
    whatYouBuild: 'A production-shaped schema with an indexed reporting query',
    sections: [
      {
        title: 'Modelling data',
        lessons: [
          'Tables, keys and relationships',
          'Choosing the right column types',
          'Normalisation without over-engineering',
        ],
      },
      {
        title: 'Querying with SQL',
        lessons: [
          'Selecting and filtering rows',
          'Joins across related tables',
          'Aggregates and reporting queries',
        ],
      },
      {
        title: 'Keeping it fast',
        lessons: [
          'Indexes that actually help',
          'Reading query plans',
          'Transactions and data integrity',
        ],
      },
    ],
  },
  {
    title: 'Python for AI Engineering',
    subtitle: 'The language and toolkit behind modern AI work',
    description:
      'Build the Python foundation every AI role expects: language essentials, NumPy and Pandas for real datasets, and the habits that make data code maintainable.',
    level: 'beginner',
    tags: ['ai', 'python', 'pandas', 'numpy'],
    outcomes: [
      'Write clear, testable Python',
      'Clean and reshape a dataset with Pandas',
      'Structure a reproducible analysis project',
    ],
    whatYouBuild: 'A cleaned dataset and analysis script you can rerun',
    sections: [
      {
        title: 'Python essentials',
        lessons: [
          'Setting up a Python environment',
          'Data types, functions and modules',
          'Working with files and APIs',
        ],
      },
      {
        title: 'Data with Python',
        lessons: [
          'NumPy arrays and vectorised maths',
          'Pandas for tabular data',
          'Cleaning and shaping a dataset',
        ],
      },
      {
        title: 'Engineering habits',
        lessons: [
          'Virtual environments and dependencies',
          'Notebooks versus scripts',
          'Testing and debugging data code',
        ],
      },
    ],
  },
  {
    title: 'Machine Learning Foundations',
    subtitle: 'Understand how models learn and how to judge them',
    description:
      'Move from data to a model you can trust. This course explains learning paradigms, walks through the core algorithms, and shows how to evaluate a model before anyone relies on it.',
    level: 'intermediate',
    tags: ['ai', 'machine learning', 'scikit-learn', 'modelling'],
    outcomes: [
      'Choose an algorithm that fits a problem',
      'Split data and avoid leakage',
      'Evaluate models with the right metrics',
    ],
    whatYouBuild: 'A trained and evaluated model with a documented baseline',
    sections: [
      {
        title: 'How models learn',
        lessons: [
          'Supervised, unsupervised and reinforcement learning',
          'Features, labels and data splits',
          'Overfitting and generalisation',
        ],
      },
      {
        title: 'Core algorithms',
        lessons: [
          'Linear and logistic regression',
          'Decision trees and ensembles',
          'Clustering and similarity',
        ],
      },
      {
        title: 'Evaluating and shipping',
        lessons: [
          'Accuracy, precision and recall',
          'Cross-validation and baselines',
          'Packaging a model for use',
        ],
      },
    ],
  },
  {
    title: 'Applied Generative AI & LLM Applications',
    subtitle: 'Build reliable products on top of language models',
    description:
      'Go beyond prompting: use model APIs safely, ground answers in your own data with retrieval, and handle the cost, latency and safety questions that come with production use.',
    level: 'advanced',
    tags: ['ai', 'genai', 'llm', 'rag'],
    outcomes: [
      'Call a model API with structured, validated output',
      'Ground answers with retrieval and citations',
      'Evaluate quality, cost and safety',
    ],
    whatYouBuild: 'A retrieval-grounded assistant with an evaluation harness',
    sections: [
      {
        title: 'Working with language models',
        lessons: [
          'Tokens, context windows and prompts',
          'Calling a model API safely',
          'Structured outputs and function calling',
        ],
      },
      {
        title: 'Retrieval and grounding',
        lessons: [
          'Embeddings and vector search',
          'Building a retrieval pipeline',
          'Grounded answers and citations',
        ],
      },
      {
        title: 'Production concerns',
        lessons: [
          'Evaluating output quality',
          'Cost, latency and rate limits',
          'Safety, privacy and guardrails',
        ],
      },
    ],
  },
]

const PATHS = [
  {
    slug: 'graduate-foundations',
    title: 'Graduate Foundations (English)',
    subtitle: 'Start your first tech role with confidence',
    icon: 'monitor-cog',
    accent: 'orange',
    level: 'beginner',
    sortOrder: 5,
    summary:
      'Moving from study into your first technology role takes more than theory. This pathway starts with the graduate programme, then adds a hands-on development lab and a full-stack bootcamp so you can show real work.\n\nYou will finish with a working understanding of how software teams operate and a project you can talk about in interviews.',
    description:
      'Begin with structured graduate training, practise in the development lab, then apply everything in the full-stack bootcamp.',
    coursePatterns: [
      ['graduate trainee', 'graduate program'],
      ['development lab', 'getting started'],
      ['full stack'],
    ],
  },
  {
    slug: 'full-stack',
    title: 'Full Stack (English)',
    subtitle: 'Ship production-ready web applications',
    icon: 'monitor-cog',
    accent: 'teal',
    level: 'intermediate',
    sortOrder: 25,
    summary:
      'Full-stack developers combine a solid front-end with the confidence to work across the stack. This pathway starts with the full-stack bootcamp and builds on it with component development.\n\nYou will practise building interfaces, connecting them to data and delivering work the way a product team expects.',
    description:
      'Build on the full-stack bootcamp with modern component development and architectural thinking.',
    coursePatterns: [
      ['full stack'],
      ['react', 'component development'],
      ['architectural thinking'],
    ],
  },
  {
    slug: 'pega',
    title: 'Pega (English)',
    subtitle: 'Design and deliver Pega applications',
    icon: 'chart',
    accent: 'sky',
    level: 'advanced',
    sortOrder: 35,
    summary:
      'Pega projects reward people who can move from blueprint to delivered application. This pathway starts with strategic design, then application delivery, and finishes with the architectural thinking senior roles expect.\n\nYou will work through the same sequence a Pega team uses on a real engagement, from requirements to architecture.',
    description:
      'Progress from Pega blueprints to constellation delivery, then architectural design for larger engagements.',
    coursePatterns: [
      ['pega blueprint', 'strategic design'],
      ['pega constellation', 'application delivery'],
      ['architectural thinking', 'pega ssa'],
    ],
  },
  {
    slug: 'new-to-it',
    title: 'New to IT? (English)',
    subtitle: 'Build a strong foundation',
    icon: 'monitor-cog',
    accent: 'rose',
    level: 'beginner',
    sortOrder: 10,
    summary:
      "It can be intimidating to jump into tech, so if you are a newbie to the IT industry, we're here to help. You can get started now by enrolling into one of our fundamental courses.\n\nYou'll learn the fundamentals for an entry-level role in IT including a baseline knowledge of hardware, software, operating systems, computer networks, data, programming, cloud and systems engineering. This training will prepare you for other training courses and career pathways.",
    description:
      'Start with IT fundamentals, then move into networking and Linux. Each course builds on the one before it, so you finish with a practical, entry-level IT foundation.',
    coursePatterns: [
      ['it fundamentals', 'information technology', 'hardware'],
      ['networking', 'network'],
      ['linux'],
    ],
    draft: true,
  },
  {
    slug: 'cyber',
    title: 'Cyber (English)',
    subtitle: 'Defend systems with confidence',
    icon: 'shield-lock',
    accent: 'teal',
    level: 'intermediate',
    sortOrder: 20,
    summary:
      'Cyber security roles reward people who understand how systems are built and how they fail. This pathway starts with security essentials before moving into the networking and Linux knowledge every defender needs.\n\nBy the end you will be able to reason about common threats, secure systems and explain the controls that protect an organisation.',
    description:
      'Build security fundamentals on top of networking and Linux so you can move into blue-team and security operations work.',
    coursePatterns: [
      ['cyber', 'security', 'ethical hacking'],
      ['networking', 'network'],
      ['linux'],
    ],
    draft: true,
  },
  {
    slug: 'data',
    title: 'Data (English)',
    subtitle: 'Turn data into decisions',
    icon: 'chart',
    accent: 'orange',
    level: 'beginner',
    sortOrder: 30,
    summary:
      'Data skills are in demand across every industry. This pathway begins with analytics and SQL foundations, then adds Python for analysis so you can work with real datasets.\n\nYou will finish able to clean, query and present data with confidence, ready for analyst or junior data science work.',
    description:
      'Move from spreadsheets and SQL to Python-driven analysis, with each course applying what you learned in the previous one.',
    coursePatterns: [
      ['data analytics', 'data science', 'sql', 'data'],
      ['python'],
      ['database'],
    ],
    draft: true,
  },
  {
    slug: 'linux',
    title: 'Linux (English)',
    subtitle: 'Command the systems behind the internet',
    icon: 'terminal',
    accent: 'slate',
    level: 'beginner',
    sortOrder: 40,
    summary:
      'Linux powers most of the web. This pathway takes you from the Linux command line to scripting and the networking concepts that make servers talk to each other.\n\nYou will practise the commands, permissions and troubleshooting skills that system administrators use every day.',
    description:
      'Learn Linux fundamentals, automate routine work with shell scripting, then add the networking knowledge that ties servers together.',
    coursePatterns: [
      ['linux'],
      ['bash', 'shell', 'scripting'],
      ['networking', 'network'],
    ],
    draft: true,
  },
  {
    slug: 'cloud',
    title: 'Cloud (English)',
    subtitle: 'Build and run systems in the cloud',
    icon: 'cloud',
    accent: 'sky',
    level: 'intermediate',
    sortOrder: 50,
    summary:
      'Cloud roles combine operating-system fluency with networking and automation. This pathway begins with cloud fundamentals, then reinforces the Linux and networking foundation cloud platforms are built on.\n\nYou will understand how cloud resources are organised, secured and connected, ready to continue into provider-specific certifications.',
    description:
      'Start with cloud concepts, then ground them in Linux and networking so you can operate real infrastructure.',
    coursePatterns: [
      ['cloud', 'aws', 'azure', 'devops'],
      ['linux'],
      ['networking', 'network'],
    ],
    draft: true,
  },
  {
    slug: 'ai-automation',
    title: 'AI & Automation (English)',
    subtitle: 'Automate the work that slows you down',
    icon: 'bot',
    accent: 'lime',
    level: 'intermediate',
    sortOrder: 60,
    summary:
      'AI and automation skills let you scale work that used to be manual. This pathway starts with applied AI and machine-learning concepts, strengthens your Python, then shows you how to automate real workflows.\n\nYou will leave able to prototype AI-assisted tools and automate repetitive tasks safely.',
    description:
      'Explore AI concepts, build the Python skills to apply them, then automate practical workflows end to end.',
    coursePatterns: [
      ['artificial intelligence', 'machine learning', 'genai', 'ai'],
      ['python'],
      ['automation'],
    ],
    draft: true,
  },
  {
    slug: 'frontend-developer',
    title: 'Frontend Developer',
    subtitle: 'Build the interfaces users actually see',
    icon: 'layout',
    accent: 'teal',
    level: 'intermediate',
    sortOrder: 80,
    summary:
      'Frontend developers turn designs into interfaces people can use on any device. This pathway starts with HTML, CSS and JavaScript, moves into component-driven development with React, then finishes with the accessibility and performance work teams release against.\n\nYou will finish with responsive components you built yourself, plus an audit you can talk through in an interview.',
    description:
      'Start with the web platform, build real components in React, then make your interfaces accessible and fast.',
    courseTitles: [
      'Frontend Foundations: HTML, CSS & JavaScript',
      'React & DX Component Development',
      'Frontend Performance & Accessibility',
    ],
  },
  {
    slug: 'backend-developer',
    title: 'Backend Developer',
    subtitle: 'Design the APIs and data layers behind a product',
    icon: 'server',
    accent: 'slate',
    level: 'advanced',
    sortOrder: 90,
    summary:
      'Backend developers own the logic, data and services an application depends on. This pathway begins with Node.js and REST API fundamentals, adds the SQL and schema design behind reliable data, then applies both across the full-stack bootcamp.\n\nYou will finish able to build, secure and test a service, and explain where it can fail under load.',
    description:
      'Learn APIs and data modelling first, then apply them end to end in the full-stack bootcamp.',
    courseTitles: [
      'Backend Foundations: Node.js & REST APIs',
      'Databases & SQL for Backend Developers',
      'Full Stack Developer Weekend Bootcamp',
    ],
  },
  {
    slug: 'ai-engineer',
    title: 'AI Engineer',
    subtitle: 'Turn AI models into working products',
    icon: 'brain',
    accent: 'lime',
    level: 'advanced',
    sortOrder: 100,
    summary:
      'AI engineers combine solid Python, a working understanding of machine learning, and the ability to ship language-model features safely. This pathway starts with Python and data handling, adds model training and evaluation, then builds retrieval-grounded generative AI applications.\n\nYou will finish with a trained model and a grounded assistant you can demonstrate, along with the evaluation habits production teams expect.',
    description:
      'Build Python and data skills, train and evaluate models, then ship a retrieval-grounded AI assistant.',
    courseTitles: [
      'Python for AI Engineering',
      'Machine Learning Foundations',
      'Applied Generative AI & LLM Applications',
    ],
  },
]

function normalize(value) {
  return (value ?? '').toLowerCase()
}

const WORD_CHAR = /[a-z0-9]/

function matchesPattern(value, pattern) {
  const haystack = normalize(value)
  if (!haystack || !pattern) return false
  if (pattern.length <= 3) {
    // Match the pattern only when it is not part of a longer word.
    let index = haystack.indexOf(pattern)
    while (index !== -1) {
      const before = index > 0 ? haystack[index - 1] : ''
      const after = haystack[index + pattern.length] ?? ''
      if (!WORD_CHAR.test(before) && !WORD_CHAR.test(after)) return true
      index = haystack.indexOf(pattern, index + 1)
    }
    return false
  }
  return haystack.includes(pattern)
}

/**
 * Creates the courses a pathway references when they are not in the catalogue
 * yet. Existing courses keep their content and are only reported as reused.
 */
async function ensureCourses() {
  for (const course of COURSE_LIBRARY) {
    const [existing] = await sql`
      select id from courses
      where lower(title) = ${course.title.toLowerCase()}
      limit 1
    `

    const lessonCount = course.sections.reduce(
      (sum, section) => sum + section.lessons.length,
      0
    )

    if (existing) {
      const [content] = await sql`
        select count(l.id)::int as lessons
        from sections s
        left join lessons l on l.section_id = s.id
        where s.course_id = ${existing.id}
      `
      if (content.lessons > 0) {
        console.log(`have  course ${course.title}`)
        continue
      }
    }

    const estimatedMinutes = lessonCount * 20

    let courseId = existing?.id
    if (!courseId) {
      const [row] = await sql`
        insert into courses (
          title, subtitle, description, price, level, status, published_at,
          estimated_minutes, outcomes, tags, what_you_build, language
        ) values (
          ${course.title}, ${course.subtitle}, ${course.description}, '0',
          ${course.level}, 'published', now(), ${estimatedMinutes},
          ${sql.json(course.outcomes)}, ${course.tags}, ${course.whatYouBuild}, 'en'
        )
        returning id
      `
      courseId = row.id
    } else {
      await sql`update courses set estimated_minutes = ${estimatedMinutes} where id = ${courseId}`
      await sql`delete from sections where course_id = ${courseId}`
    }

    for (let sectionIndex = 0; sectionIndex < course.sections.length; sectionIndex += 1) {
      const section = course.sections[sectionIndex]
      const [sectionRow] = await sql`
        insert into sections (course_id, title, order_index)
        values (${courseId}, ${section.title}, ${sectionIndex})
        returning id
      `

      for (let lessonIndex = 0; lessonIndex < section.lessons.length; lessonIndex += 1) {
        await sql`
          insert into lessons (section_id, title, duration, order_index, estimated_minutes)
          values (${sectionRow.id}, ${section.lessons[lessonIndex]}, '6:00', ${lessonIndex}, 20)
        `
      }
    }

    console.log(`new   course ${course.title} (${lessonCount} lessons)`)
  }
}

function pickCourse(allCourses, patterns, usedIds) {
  for (const pattern of patterns) {
    const needle = normalize(pattern)
    const hit = allCourses.find((course) => {
      if (usedIds.has(course.id)) return false
      if (matchesPattern(course.title, needle)) return true
      return (course.tags ?? []).some((tag) => matchesPattern(tag, needle))
    })
    if (hit) return hit
  }
  return null
}

try {
  await ensureCourses()

  const allCourses = await sql`
    select id, title, tags, estimated_minutes
    from courses
    where status = 'published' and coalesce(is_capstone, false) = false
    order by created_at asc
  `

  if (allCourses.length === 0) {
    console.warn('No published courses found. Seed courses before running this script.')
  }

  const byTitle = new Map(
    allCourses.map((course) => [course.title.toLowerCase(), course])
  )

  for (const path of PATHS) {
    if (path.draft) {
      console.log(`skip  ${path.slug} (reference pathway, no local catalogue)`)
      continue
    }

    const used = new Set()
    const matched = []
    const expected =
      (path.courseTitles?.length ?? 0) + (path.coursePatterns?.length ?? 0)

    for (const title of path.courseTitles ?? []) {
      const course = byTitle.get(title.toLowerCase())
      if (course && !used.has(course.id)) {
        used.add(course.id)
        matched.push(course)
      }
    }

    for (const patterns of path.coursePatterns ?? []) {
      const course = pickCourse(allCourses, patterns, used)
      if (course) {
        used.add(course.id)
        matched.push(course)
      }
    }

    if (matched.length === 0) {
      await sql`
        update career_paths set status = 'draft', updated_at = now()
        where slug = ${path.slug}
      `
      await sql`
        delete from career_path_courses
        where path_id in (select id from career_paths where slug = ${path.slug})
      `
      console.warn(`skip  ${path.slug} (no matching published courses)`)
      continue
    }

    const estimatedMinutes = matched.reduce(
      (sum, course) => sum + (course.estimated_minutes ?? 0),
      0
    )

    const [row] = await sql`
      insert into career_paths (
        slug, title, subtitle, summary, description, icon, accent, level,
        estimated_minutes, sort_order, status, updated_at
      ) values (
        ${path.slug}, ${path.title}, ${path.subtitle}, ${path.summary},
        ${path.description}, ${path.icon}, ${path.accent}, ${path.level},
        ${estimatedMinutes || null}, ${path.sortOrder}, 'published', now()
      )
      on conflict (slug) do update set
        title = excluded.title,
        subtitle = excluded.subtitle,
        summary = excluded.summary,
        description = excluded.description,
        icon = excluded.icon,
        accent = excluded.accent,
        level = excluded.level,
        estimated_minutes = excluded.estimated_minutes,
        sort_order = excluded.sort_order,
        status = 'published',
        updated_at = now()
      returning id
    `

    await sql.begin(async (tx) => {
      await tx`delete from career_path_courses where path_id = ${row.id}`
      for (let index = 0; index < matched.length; index += 1) {
        await tx`
          insert into career_path_courses (path_id, course_id, position)
          values (${row.id}, ${matched[index].id}, ${index + 1})
        `
      }
    })

    const skipped = expected - matched.length
    console.log(
      `ok    ${path.slug} (${matched.length} courses${skipped > 0 ? `, ${skipped} unmatched slot(s)` : ''})`
    )
  }

  console.log('Career pathways seeded')
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await sql.end()
}
