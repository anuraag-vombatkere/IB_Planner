-- IBOS schema. Run once in the Supabase SQL editor (safe to re-run).

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  full_name text not null default '',
  target_points int not null default 38 check (target_points between 24 and 45),
  -- [{ "id": "physics", "name": "Physics", "level": "HL" }, ...]: HL first, then SL (3+3 or 4+2)
  subjects jsonb not null default '[]'::jsonb,
  onboarding_complete boolean not null default false
);

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  completed boolean not null default false,
  due_date date,
  -- subject name, 'TOK / EE', 'EPS / College' or 'Others'
  column_name text not null,
  ia_tag text,
  created_at timestamptz not null default now()
);

create table if not exists public.internal_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_name text not null,
  ia_tag text not null,
  research_question text not null default '',
  description text not null default '',
  status text not null default 'Topic Selection' check (
    status in ('Topic Selection', 'Research', 'First Draft', 'Final Polish', 'Submitted')
  ),
  due_date date,
  unique (user_id, ia_tag)
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_name text not null,
  duration_seconds int not null check (duration_seconds > 0),
  logged_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exam_name text not null check (length(trim(exam_name)) > 0),
  exam_date date not null, -- first day; each subject's own day is in subject_dates
  unique (id, user_id)
);
-- { "Physics": "2027-03-12", ... }: subjects sit the same exam on different days
alter table public.exams add column if not exists subject_dates jsonb not null default '{}'::jsonb;

create table if not exists public.syllabus_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exam_id uuid not null,
  subject_name text not null,
  topic_id text not null,
  is_tested boolean not null default false,
  is_completed boolean not null default false,
  unique (user_id, exam_id, subject_name, topic_id),
  -- composite key: progress can only point at the same user's exam
  foreign key (exam_id, user_id) references public.exams (id, user_id) on delete cascade
);

create table if not exists public.important_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  url text not null default '',
  -- 'link' | 'seating' | 'candidate' | 'guide:<subject id>'
  category text not null default 'link',
  -- free text, or JSON for seating rows: { date, room, seat, pinned }
  notes text not null default ''
);

-- Topics a student adds themselves (syllabus_progress has no title column).
create table if not exists public.custom_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_name text not null,
  parent_id text, -- null = new top-level topic
  title text not null check (length(trim(title)) > 0),
  created_at timestamptz not null default now()
);

-- Grade calculator: one row per exam and subject. exam_key is from STEPS in lib/grades.ts.
create table if not exists public.report_marks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exam_key text not null,
  subject_name text not null,
  -- [{ "id": "...", "label": "Paper 1", "mark": "32/40", "weight": "40" }, ...]
  papers jsonb not null default '[]'::jsonb,
  -- absent with a valid reason (Abs*) or late joiner (LJ)
  absent boolean not null default false,
  unique (user_id, exam_key, subject_name)
);

-- Predicted grade thresholds released by the school, per subject.
create table if not exists public.predicted_thresholds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_name text not null,
  -- minimum percent for each grade, as typed: { "7": "82", "6": "70", ..., "2": "20" }
  minimums jsonb not null default '{}'::jsonb,
  unique (user_id, subject_name)
);

create index if not exists todos_user_idx on public.todos (user_id, column_name);
create index if not exists sessions_user_idx on public.study_sessions (user_id, logged_at);
create index if not exists exams_user_idx on public.exams (user_id, exam_date);
create index if not exists progress_exam_idx on public.syllabus_progress (exam_id, user_id);
create index if not exists links_user_idx on public.important_links (user_id, category);
create index if not exists custom_topics_user_idx on public.custom_topics (user_id, subject_name);

-- Row-Level Security: every row is visible and writable only to its owner.
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'todos', 'internal_assessments', 'study_sessions',
    'exams', 'syllabus_progress', 'important_links', 'custom_topics', 'report_marks', 'predicted_thresholds'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Create a profile row for every new sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lets a signed-in student delete their own account. Every table references
-- auth.users with "on delete cascade", so this removes all their data too.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- Live sync for tasks and IAs across tabs and devices.
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['todos', 'internal_assessments'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- Make the API see new tables and columns straight away.
notify pgrst, 'reload schema';
