-- Assessment Centre: publishable assignments and enrolment-aware submission access.
alter table public.assignments
  add column if not exists published boolean not null default false,
  add column if not exists instructions text;

-- Replace the original broad assignment read policy.
drop policy if exists "Assignments visible to enrolled learners and staff" on public.assignments;
create policy "Staff and enrolled learners read assignments" on public.assignments
for select to authenticated
using (
  public.is_staff()
  or (
    published = true
    and exists (
      select 1 from public.enrollments e
      where e.course_id = assignments.course_id and e.student_id = auth.uid()
    )
  )
);

-- Students may submit only to published assignments in courses they have joined.
drop policy if exists "Students submit own work" on public.submissions;
create policy "Enrolled learners submit published assignments" on public.submissions
for insert to authenticated
with check (
  student_id = auth.uid()
  and exists (
    select 1 from public.assignments a
    join public.enrollments e on e.course_id = a.course_id
    where a.id = assignment_id and a.published = true and e.student_id = auth.uid()
  )
);

-- Students can revise an ungraded submission while the assignment remains published.
drop policy if exists "Students update own submissions" on public.submissions;
create policy "Learners revise own ungraded submissions" on public.submissions
for update to authenticated
using (
  student_id = auth.uid()
  and not exists (select 1 from public.grades g where g.submission_id = submissions.id)
)
with check (
  student_id = auth.uid()
  and exists (
    select 1 from public.assignments a
    join public.enrollments e on e.course_id = a.course_id
    where a.id = assignment_id and a.published = true and e.student_id = auth.uid()
  )
  and not exists (select 1 from public.grades g where g.submission_id = submissions.id)
);

-- Keep grading scores within the assignment's configured maximum.
create or replace function public.validate_grade_score()
returns trigger language plpgsql security definer set search_path=public as $$
declare max_allowed numeric(7,2);
begin
  select a.max_score into max_allowed
  from public.submissions s
  join public.assignments a on a.id = s.assignment_id
  where s.id = new.submission_id;
  if max_allowed is null or new.score < 0 or new.score > max_allowed then
    raise exception 'Score must be between 0 and the assignment maximum (%)', max_allowed;
  end if;
  return new;
end; $$;
drop trigger if exists enforce_grade_score_range on public.grades;
create trigger enforce_grade_score_range before insert or update of score, submission_id
on public.grades for each row execute function public.validate_grade_score();

create index if not exists assignments_course_due_idx on public.assignments(course_id, due_at);
create index if not exists submissions_assignment_idx on public.submissions(assignment_id, submitted_at desc);

-- The original starter exposed answer_key values to every authenticated account.
-- Until a server-side quiz delivery/grading endpoint is added, restrict question
-- records (including answer keys) to staff rather than leaking assessment answers.
drop policy if exists "Questions visible to authenticated users" on public.questions;
create policy "Staff read question bank" on public.questions
for select to authenticated using (public.is_staff());
