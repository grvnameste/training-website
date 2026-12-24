-- All-access plans replace per-course purchase. A plan grants every published
-- course in every published career pathway while it is active; the ordered
-- pathway rule still decides the sequence in which courses may be enrolled.

create table if not exists "plans" (
  "id" uuid primary key default gen_random_uuid(),
  "slug" text not null,
  "name" text not null,
  "tagline" text,
  "description" text,
  "price" numeric not null default 0,
  "currency" text not null default 'INR',
  "interval" text not null default 'month',
  "features" jsonb not null default '[]'::jsonb,
  "all_courses" boolean not null default true,
  "sort_order" integer not null default 0,
  "status" text not null default 'published',
  "is_featured" boolean not null default false,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  constraint "plans_slug_key" unique ("slug"),
  constraint "plans_interval_check" check ("interval" in ('month', 'year')),
  constraint "plans_status_check" check ("status" in ('draft', 'published', 'archived')),
  constraint "plans_price_check" check ("price" >= 0)
);

create index if not exists "plans_status_sort_idx"
  on "plans" ("status", "sort_order");

create table if not exists "student_plans" (
  "id" uuid primary key default gen_random_uuid(),
  "student_id" uuid not null references "profiles" ("id") on delete cascade,
  "plan_id" uuid not null references "plans" ("id") on delete restrict,
  "status" text not null default 'active',
  "source" text not null default 'self',
  "granted_by" uuid references "users" ("id") on delete set null,
  "started_at" timestamptz not null default now(),
  "current_period_end" timestamptz not null,
  "cancelled_at" timestamptz,
  "created_at" timestamptz not null default now(),
  "updated_at" timestamptz not null default now(),
  constraint "student_plans_status_check"
    check ("status" in ('active', 'cancelled', 'expired')),
  constraint "student_plans_source_check"
    check ("source" in ('self', 'admin', 'org'))
);

create index if not exists "student_plans_student_idx"
  on "student_plans" ("student_id");
create index if not exists "student_plans_plan_idx"
  on "student_plans" ("plan_id");
-- A student holds at most one active plan at a time.
create unique index if not exists "student_plans_active_student_key"
  on "student_plans" ("student_id")
  where "status" = 'active';

-- The application reads/writes through the server connection, which bypasses RLS.
alter table "plans" enable row level security;
alter table "student_plans" enable row level security;

revoke all on "plans" from anon, authenticated;
revoke all on "student_plans" from anon, authenticated;

grant all on "plans" to service_role;
grant all on "student_plans" to service_role;
