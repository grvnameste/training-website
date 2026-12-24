-- Public certificate verification: serial, random verification token, revocation.
alter table "certificates" add column if not exists "serial" text;
alter table "certificates" add column if not exists "verification_token" text;
alter table "certificates" add column if not exists "revoked_at" timestamp;

-- Backfill existing certificates before enforcing NOT NULL.
update "certificates"
set "serial" = 'RNR-' || to_char(coalesce("issued_at", now()), 'YYYY') || '-' ||
  upper(substr(replace("id"::text, '-', ''), 1, 8)),
  "verification_token" = md5("id"::text || random()::text || clock_timestamp()::text)
where "serial" is null or "verification_token" is null;

alter table "certificates" alter column "serial" set not null;
alter table "certificates" alter column "verification_token" set not null;

alter table "certificates" add constraint "certificates_serial_unique" unique ("serial");
alter table "certificates" add constraint "certificates_verification_token_unique" unique ("verification_token");
