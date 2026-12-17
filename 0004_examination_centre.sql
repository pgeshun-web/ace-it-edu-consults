-- Timed objective examinations. Correct answers are stored separately and never
-- selectable by learners. Run after migrations 0001-0003.
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  instructions text,
  duration_minutes integer not null check (duration_minutes between 1 and 300),
  published boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  question_text text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) >= 2),
  marks numeric(7,2) not null default 1 check (marks > 0),
  position integer not null default 0
);
create table if not exists public.exam_answer_keys (
  question_id uuid primary key references public.exam_questions(id) on delete cascade,
  correct_option integer not null check (correct_option >= 0),
  explanation text
);
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','expired')),
  score numeric(8,2),
  max_score numeric(8,2) not null default 0,
  unique(exam_id, student_id, id)
);
create unique index if not exists one_active_or_final_attempt_per_exam
  on public.exam_attempts(exam_id, student_id) where status in ('in_progress','submitted','expired');
create table if not exists public.exam_responses (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.exam_questions(id) on delete cascade,
  selected_option integer not null check (selected_option >= 0),
  unique(attempt_id, question_id)
);

alter table public.exams enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_answer_keys enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.exam_responses enable row level security;

create policy "Staff manage exams" on public.exams for all to authenticated
using (public.is_staff()) with check (public.is_staff());
create policy "Enrolled learners read published exams" on public.exams for select to authenticated
using (published and exists(select 1 from public.enrollments e where e.course_id=exams.course_id and e.student_id=auth.uid()));
create policy "Staff manage exam questions" on public.exam_questions for all to authenticated
using (public.is_staff()) with check (public.is_staff());
create policy "Learners read published exam questions" on public.exam_questions for select to authenticated
using (exists(select 1 from public.exams x join public.enrollments e on e.course_id=x.course_id where x.id=exam_questions.exam_id and x.published and e.student_id=auth.uid()));
create policy "Staff only answer keys" on public.exam_answer_keys for all to authenticated
using (public.is_staff()) with check (public.is_staff());
create policy "Learners and staff read attempts" on public.exam_attempts for select to authenticated
using (student_id=auth.uid() or public.is_staff());
create policy "Learners start own published exam" on public.exam_attempts for insert to authenticated
with check (student_id=auth.uid() and status='in_progress' and submitted_at is null and exists(select 1 from public.exams x join public.enrollments e on e.course_id=x.course_id where x.id=exam_id and x.published and e.student_id=auth.uid()));
create policy "Staff read all responses and learners read own" on public.exam_responses for select to authenticated
using (public.is_staff() or exists(select 1 from public.exam_attempts a where a.id=attempt_id and a.student_id=auth.uid()));
create policy "Learners save responses during active attempt" on public.exam_responses for insert to authenticated
with check (exists(select 1 from public.exam_attempts a join public.exams x on x.id=a.exam_id join public.exam_questions q on q.exam_id=x.id where a.id=attempt_id and a.student_id=auth.uid() and a.status='in_progress' and now() < a.started_at + make_interval(mins=>x.duration_minutes) and q.id=question_id));
create policy "Learners revise responses during active attempt" on public.exam_responses for update to authenticated
using (exists(select 1 from public.exam_attempts a join public.exams x on x.id=a.exam_id where a.id=attempt_id and a.student_id=auth.uid() and a.status='in_progress' and now() < a.started_at + make_interval(mins=>x.duration_minutes)))
with check (exists(select 1 from public.exam_attempts a join public.exams x on x.id=a.exam_id join public.exam_questions q on q.exam_id=x.id where a.id=attempt_id and a.student_id=auth.uid() and a.status='in_progress' and now() < a.started_at + make_interval(mins=>x.duration_minutes) and q.id=question_id));

-- Only this function can finalize an attempt and calculate its score. It never
-- returns the answer key to the browser.
create or replace function public.submit_exam_attempt(p_attempt_id uuid)
returns table(final_status text, final_score numeric, total_marks numeric)
language plpgsql security definer set search_path=public as $$
declare a public.exam_attempts%rowtype; duration integer; earned numeric(8,2); possible numeric(8,2);
begin
  select * into a from public.exam_attempts where id=p_attempt_id and student_id=auth.uid() for update;
  if not found then raise exception 'Attempt not found'; end if;
  if a.status <> 'in_progress' then
    return query select a.status, coalesce(a.score,0), a.max_score; return;
  end if;
  select duration_minutes into duration from public.exams where id=a.exam_id;
  select coalesce(sum(q.marks),0) into possible from public.exam_questions q where q.exam_id=a.exam_id;
  select coalesce(sum(case when r.selected_option=k.correct_option then q.marks else 0 end),0)
    into earned
    from public.exam_questions q
    join public.exam_answer_keys k on k.question_id=q.id
    left join public.exam_responses r on r.question_id=q.id and r.attempt_id=a.id
    where q.exam_id=a.exam_id;
  update public.exam_attempts set status=case when now() > a.started_at + make_interval(mins=>duration) then 'expired' else 'submitted' end,
    submitted_at=now(), score=earned, max_score=possible where id=a.id
    returning * into a;
  return query select a.status, earned, possible;
end; $$;
revoke all on function public.submit_exam_attempt(uuid) from public;
grant execute on function public.submit_exam_attempt(uuid) to authenticated;

create index if not exists exams_course_idx on public.exams(course_id, published);
create index if not exists exam_questions_order_idx on public.exam_questions(exam_id, position);
create index if not exists exam_attempts_student_idx on public.exam_attempts(student_id, started_at desc);
