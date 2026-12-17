-- Ace It Virtual Classroom: course-linked sessions, attendance and announcements.
alter table public.live_sessions
  add column if not exists course_id uuid references public.courses(id) on delete set null;

create table if not exists public.class_attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'present' check (status in ('present','late','absent')),
  note text,
  marked_by uuid not null references public.profiles(id),
  marked_at timestamptz not null default now(),
  unique(session_id, student_id)
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  body text not null,
  published boolean not null default true,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.class_attendance enable row level security;
alter table public.announcements enable row level security;

create policy "Staff manage attendance" on public.class_attendance
for all to authenticated using (public.is_staff()) with check (public.is_staff() and marked_by = auth.uid());
create policy "Learners view own attendance" on public.class_attendance
for select to authenticated using (student_id = auth.uid());

create policy "Staff manage announcements" on public.announcements
for all to authenticated using (public.is_staff()) with check (public.is_staff() and created_by = auth.uid());
create policy "Learners read relevant published announcements" on public.announcements
for select to authenticated using (
  published = true and (
    course_id is null or exists (
      select 1 from public.enrollments e
      where e.course_id = announcements.course_id and e.student_id = auth.uid()
    )
  )
);

create index if not exists live_sessions_course_starts_idx on public.live_sessions(course_id, starts_at);
create index if not exists class_attendance_session_idx on public.class_attendance(session_id);
create index if not exists announcements_course_created_idx on public.announcements(course_id, created_at desc);
