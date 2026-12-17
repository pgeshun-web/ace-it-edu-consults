-- Ace It Edu Consults initial database schema.
-- Run this file in Supabase SQL Editor on a NEW project.
create extension if not exists pgcrypto;

create type public.app_role as enum ('student','teacher','admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role public.app_role not null default 'student',
  created_at timestamptz not null default now()
);
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  description text,
  level text,
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique(course_id,student_id)
);
create table public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  class_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  meet_url text not null check (meet_url ~ '^https://meet\.google\.com/'),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  topic text,
  notes_url text,
  video_url text,
  position integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  instructions text,
  due_at timestamptz,
  max_score numeric(7,2) not null default 100,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answer_text text,
  file_url text,
  submitted_at timestamptz not null default now(),
  unique(assignment_id,student_id)
);
create table public.grades (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.submissions(id) on delete cascade,
  grader_id uuid not null references public.profiles(id),
  score numeric(7,2) not null,
  feedback text,
  graded_at timestamptz not null default now()
);
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  topic text,
  question_text text not null,
  question_type text not null check(question_type in ('multiple_choice','short_answer','structured')),
  options jsonb,
  answer_key jsonb,
  marks numeric(7,2) not null default 1,
  explanation text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- New accounts become students by default. Promote trusted staff manually in SQL.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,full_name,role)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''), 'student')
  on conflict(id) do nothing;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_user_role()
returns public.app_role language sql stable security definer set search_path=public as $$
  select role from public.profiles where id=auth.uid()
$$;
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(public.current_user_role() in ('teacher','admin'),false)
$$;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.live_sessions enable row level security;
alter table public.lessons enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.grades enable row level security;
alter table public.questions enable row level security;

create policy "Profiles visible to self and staff" on public.profiles for select to authenticated
using(id=auth.uid() or public.is_staff());
create policy "Users update own basic profile" on public.profiles for update to authenticated
using(id=auth.uid()) with check(id=auth.uid() and role=(select role from public.profiles p where p.id=auth.uid()));

create policy "Published courses visible to learners" on public.courses for select to authenticated
using(published=true or public.is_staff());
create policy "Staff manage courses" on public.courses for all to authenticated
using(public.is_staff()) with check(public.is_staff());

create policy "Learners see own enrollments; staff see all" on public.enrollments for select to authenticated
using(student_id=auth.uid() or public.is_staff());
create policy "Staff manage enrollments" on public.enrollments for all to authenticated
using(public.is_staff()) with check(public.is_staff());

create policy "Sessions visible to authenticated users" on public.live_sessions for select to authenticated using(true);
create policy "Staff manage live sessions" on public.live_sessions for all to authenticated
using(public.is_staff()) with check(public.is_staff() and created_by=auth.uid());

create policy "Published lessons visible to learners" on public.lessons for select to authenticated
using(published=true or public.is_staff());
create policy "Staff manage lessons" on public.lessons for all to authenticated
using(public.is_staff()) with check(public.is_staff());

create policy "Assignments visible to enrolled learners and staff" on public.assignments for select to authenticated
using(public.is_staff() or exists(select 1 from public.enrollments e where e.course_id=assignments.course_id and e.student_id=auth.uid()));
create policy "Staff manage assignments" on public.assignments for all to authenticated
using(public.is_staff()) with check(public.is_staff());

create policy "Students see own submissions; staff see all" on public.submissions for select to authenticated
using(student_id=auth.uid() or public.is_staff());
create policy "Students submit own work" on public.submissions for insert to authenticated
with check(student_id=auth.uid());
create policy "Students update own submissions" on public.submissions for update to authenticated
using(student_id=auth.uid()) with check(student_id=auth.uid());
create policy "Staff grade and manage submissions" on public.submissions for all to authenticated
using(public.is_staff()) with check(public.is_staff());

create policy "Grades visible to owner and staff" on public.grades for select to authenticated
using(public.is_staff() or exists(select 1 from public.submissions s where s.id=grades.submission_id and s.student_id=auth.uid()));
create policy "Staff manage grades" on public.grades for all to authenticated
using(public.is_staff()) with check(public.is_staff() and grader_id=auth.uid());

create policy "Questions visible to authenticated users" on public.questions for select to authenticated using(true);
create policy "Staff manage questions" on public.questions for all to authenticated
using(public.is_staff()) with check(public.is_staff());

-- Learners may enrol themselves in published courses only.
create policy "Students enrol themselves in published courses" on public.enrollments
for insert to authenticated
with check (
  student_id = auth.uid()
  and exists (select 1 from public.courses c where c.id = course_id and c.published = true)
);
