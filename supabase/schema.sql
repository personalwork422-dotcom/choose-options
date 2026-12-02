create table if not exists public.teacher_feature_submissions (
  id uuid primary key default gen_random_uuid(),
  teacher_name text not null,
  teacher_email text not null,
  academy_name text,
  student_count text,
  student_market text,
  preferred_language text,
  main_priority text,
  additional_notes text,
  selected_features jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.teacher_feature_submissions enable row level security;

-- Submissions are written only by the server-side function using the service role.
-- No anonymous or authenticated client policies are created.
revoke all on table public.teacher_feature_submissions from anon, authenticated;
grant all on table public.teacher_feature_submissions to service_role;