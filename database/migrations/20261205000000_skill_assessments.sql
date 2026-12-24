-- Verified skills portfolio: skill catalogue, per-profile skill state, question bank,
-- assessments and attempt history.
-- `profiles.skills` (json array of names) is promoted into skills/user_skills; the JSON
-- column is kept in sync by the skill service for compatibility with quiz matching and
-- onboarding recommendations.

create table if not exists "skills" (
  "id" uuid primary key default gen_random_uuid(),
  "name" text not null,
  "slug" text not null,
  "category" text,
  "aliases" jsonb not null default '[]'::jsonb,
  "created_at" timestamptz not null default now(),
  constraint "skills_slug_unique" unique ("slug")
);

create table if not exists "user_skills" (
  "id" uuid primary key default gen_random_uuid(),
  "profile_id" uuid not null references "profiles" ("id") on delete cascade,
  "skill_id" uuid not null references "skills" ("id") on delete cascade,
  "self_rating" integer not null default 50,
  "level" text not null default 'beginner',
  "verified_rating" integer,
  "verified_at" timestamptz,
  "status" text not null default 'not_attempted',
  "attempts_used" integer not null default 0,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  constraint "user_skills_profile_skill_key" unique ("profile_id", "skill_id"),
  constraint "user_skills_self_rating_range" check ("self_rating" between 0 and 100),
  constraint "user_skills_verified_rating_range" check (
    "verified_rating" is null or "verified_rating" between 0 and 100
  ),
  constraint "user_skills_status_check" check (
    "status" in ('not_attempted', 'in_progress', 'verified', 'exhausted')
  ),
  constraint "user_skills_attempts_used_range" check ("attempts_used" between 0 and 3)
);

create index if not exists "user_skills_profile_idx" on "user_skills" ("profile_id");

create table if not exists "questions" (
  "id" uuid primary key default gen_random_uuid(),
  "skill_id" uuid not null references "skills" ("id") on delete cascade,
  "prompt" text not null,
  "options" jsonb not null,
  "correct_index" integer not null,
  "explanation" text,
  "topic" text,
  "difficulty" text not null default 'medium',
  "active" boolean not null default true,
  "created_at" timestamptz not null default now()
);

create index if not exists "questions_skill_idx" on "questions" ("skill_id");

create table if not exists "assessments" (
  "id" uuid primary key default gen_random_uuid(),
  "skill_id" uuid not null references "skills" ("id") on delete cascade,
  "title" text not null,
  "pass_score" integer not null default 70,
  "time_limit_minutes" integer,
  "question_count" integer not null default 10,
  "active" boolean not null default true,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  constraint "assessments_skill_key" unique ("skill_id"),
  constraint "assessments_pass_score_range" check ("pass_score" between 70 and 100)
);

create table if not exists "assessment_attempts" (
  "id" uuid primary key default gen_random_uuid(),
  "assessment_id" uuid not null references "assessments" ("id") on delete cascade,
  "profile_id" uuid not null references "profiles" ("id") on delete cascade,
  "attempt_no" integer not null,
  "answers" jsonb,
  "score" integer not null default 0,
  "total_questions" integer not null default 0,
  "percentage" integer not null default 0,
  "passed" boolean not null default false,
  "started_at" timestamptz not null default now(),
  "submitted_at" timestamptz,
  constraint "assessment_attempts_assessment_profile_attempt_key" unique (
    "assessment_id", "profile_id", "attempt_no"
  ),
  constraint "assessment_attempts_attempt_no_range" check ("attempt_no" between 1 and 3)
);

create index if not exists "assessment_attempts_profile_idx"
  on "assessment_attempts" ("profile_id");

-- Promote the existing free-text profile skills into the catalogue.
with raw as (
  select
    p."id" as profile_id,
    btrim(
      case
        when jsonb_typeof(t."value") = 'string' then t."value" #>> '{}'
        when jsonb_typeof(t."value") = 'object' then t."value" ->> 'name'
        else null
      end
    ) as name
  from "profiles" p
  cross join lateral jsonb_array_elements(
    case
      when jsonb_typeof(p."skills") = 'array' then p."skills"
      else '[]'::jsonb
    end
  ) as t("value")
),
named as (
  select
    name,
    trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g')) as slug
  from (
    select distinct on (lower(name)) name from raw where name is not null and name <> ''
    order by lower(name)
  ) trimmed
)
insert into "skills" ("name", "slug")
select name, slug from named where slug <> ''
on conflict ("slug") do nothing;

with raw as (
  select
    p."id" as profile_id,
    btrim(
      case
        when jsonb_typeof(t."value") = 'string' then t."value" #>> '{}'
        when jsonb_typeof(t."value") = 'object' then t."value" ->> 'name'
        else null
      end
    ) as name
  from "profiles" p
  cross join lateral jsonb_array_elements(
    case
      when jsonb_typeof(p."skills") = 'array' then p."skills"
      else '[]'::jsonb
    end
  ) as t("value")
)
insert into "user_skills" ("profile_id", "skill_id")
select distinct
  raw.profile_id,
  s."id"
from raw
join "skills" s
  on s."slug" = trim(both '-' from regexp_replace(lower(raw.name), '[^a-z0-9]+', '-', 'g'))
where raw.name is not null and raw.name <> ''
on conflict ("profile_id", "skill_id") do nothing;
