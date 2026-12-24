-- Career pathways: curated, ordered course tracks and the student's current pathway.
-- Switching a pathway updates student_career_paths in place; enrollments and lesson
-- progress are untouched, so switching never loses learning history.

create table if not exists "career_paths" (
  "id" uuid primary key default gen_random_uuid(),
  "slug" text not null,
  "title" text not null,
  "subtitle" text,
  "summary" text,
  "description" text,
  "icon" text not null default 'monitor-cog',
  "accent" text not null default 'teal',
  "level" text not null default 'beginner',
  "estimated_minutes" integer,
  "sort_order" integer not null default 0,
  "status" text not null default 'published',
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  constraint "career_paths_slug_key" unique ("slug"),
  constraint "career_paths_status_check" check ("status" in ('draft', 'published', 'archived')),
  constraint "career_paths_accent_check" check (
    "accent" in ('rose', 'teal', 'orange', 'slate', 'sky', 'lime')
  ),
  constraint "career_paths_estimated_minutes_check" check (
    "estimated_minutes" is null or "estimated_minutes" >= 0
  )
);

create index if not exists "career_paths_status_sort_idx"
  on "career_paths" ("status", "sort_order");

create table if not exists "career_path_courses" (
  "id" uuid primary key default gen_random_uuid(),
  "path_id" uuid not null references "career_paths" ("id") on delete cascade,
  "course_id" uuid not null references "courses" ("id") on delete cascade,
  "position" integer not null,
  "created_at" timestamptz not null default now(),
  constraint "career_path_courses_path_course_key" unique ("path_id", "course_id"),
  constraint "career_path_courses_path_position_key" unique ("path_id", "position"),
  constraint "career_path_courses_position_check" check ("position" > 0)
);

create index if not exists "career_path_courses_path_idx"
  on "career_path_courses" ("path_id");
create index if not exists "career_path_courses_course_idx"
  on "career_path_courses" ("course_id");

create table if not exists "student_career_paths" (
  "student_id" uuid primary key references "profiles" ("id") on delete cascade,
  "path_id" uuid not null references "career_paths" ("id") on delete restrict,
  "selected_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now()
);

create index if not exists "student_career_paths_path_idx"
  on "student_career_paths" ("path_id");

-- The application reads/writes through the server connection, which bypasses RLS.
alter table "career_paths" enable row level security;
alter table "career_path_courses" enable row level security;
alter table "student_career_paths" enable row level security;

revoke all on "career_paths" from anon, authenticated;
revoke all on "career_path_courses" from anon, authenticated;
revoke all on "student_career_paths" from anon, authenticated;

grant all on "career_paths" to service_role;
grant all on "career_path_courses" to service_role;
grant all on "student_career_paths" to service_role;
