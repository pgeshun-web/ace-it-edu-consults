-- Parent/guardian portal. Run after migrations 0001-0005.
-- Guardians request a link; the learner must approve it before any records are shared.
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists account_type text not null default 'student' check(account_type in ('student','parent'));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,full_name,email,role,account_type)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),new.email,'student'::public.app_role,
    case when new.raw_user_meta_data->>'account_type'='parent' then 'parent' else 'student' end)
  on conflict(id) do update set email=excluded.email;
  return new;
end; $$;

update public.profiles p set email=u.email from auth.users u where u.id=p.id and p.email is distinct from u.email;
create index if not exists profiles_email_lower_idx on public.profiles(lower(email));

create table if not exists public.guardian_student_links (
  id uuid primary key default gen_random_uuid(),
  guardian_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  requested_at timestamptz not null default now(),
  responded_at timestamptz,
  unique(guardian_id,student_id),
  check(guardian_id <> student_id)
);
alter table public.guardian_student_links enable row level security;

create or replace function public.is_guardian_of(p_student uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.guardian_student_links l where l.guardian_id=auth.uid() and l.student_id=p_student and l.status='approved')
$$;
create or replace function public.has_guardian(p_guardian uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.guardian_student_links l where l.guardian_id=p_guardian and l.student_id=auth.uid() and l.status='approved')
$$;

create policy "Guardians and learners view their link requests" on public.guardian_student_links
for select to authenticated using(guardian_id=auth.uid() or student_id=auth.uid() or public.is_staff());
create policy "Staff manage guardian links" on public.guardian_student_links
for all to authenticated using(public.is_staff()) with check(public.is_staff());

create or replace function public.request_guardian_link(p_student_email text)
returns text language plpgsql security definer set search_path=public as $$
declare target_id uuid;
begin
  if not exists(select 1 from public.profiles where id=auth.uid() and account_type='parent') then raise exception 'Only parent accounts can request a link'; end if;
  select id into target_id from public.profiles where lower(email)=lower(trim(p_student_email)) and role='student' limit 1;
  if target_id is not null then
    insert into public.guardian_student_links(guardian_id,student_id,status)
    values(auth.uid(),target_id,'pending')
    on conflict(guardian_id,student_id) do update set status='pending',requested_at=now(),responded_at=null;
  end if;
  -- Same response whether or not an account matched, reducing email enumeration.
  return 'If a learner account matches, a connection request is awaiting their approval.';
end; $$;
revoke all on function public.request_guardian_link(text) from public;
grant execute on function public.request_guardian_link(text) to authenticated;

create or replace function public.respond_guardian_link(p_link_id uuid,p_approve boolean)
returns text language plpgsql security definer set search_path=public as $$
begin
  update public.guardian_student_links set status=case when p_approve then 'approved' else 'rejected' end,responded_at=now()
  where id=p_link_id and student_id=auth.uid() and status='pending';
  if not found then raise exception 'Pending request not found'; end if;
  return case when p_approve then 'Guardian connection approved.' else 'Guardian request declined.' end;
end; $$;
revoke all on function public.respond_guardian_link(uuid,boolean) from public;
grant execute on function public.respond_guardian_link(uuid,boolean) to authenticated;

-- Extend read access only to a guardian whose link has been approved by the learner.
create policy "Guardians view linked learner profiles" on public.profiles for select to authenticated
using(public.is_guardian_of(id));
create policy "Guardians view linked learner enrollments" on public.enrollments for select to authenticated
using(public.is_guardian_of(student_id));
create policy "Guardians view linked learner submissions" on public.submissions for select to authenticated
using(public.is_guardian_of(student_id));
create policy "Guardians view linked learner grades" on public.grades for select to authenticated
using(exists(select 1 from public.submissions s where s.id=grades.submission_id and public.is_guardian_of(s.student_id)));
create policy "Guardians view linked learner exam attempts" on public.exam_attempts for select to authenticated
using(public.is_guardian_of(student_id));
create policy "Guardians view linked learner exam responses" on public.exam_responses for select to authenticated
using(exists(select 1 from public.exam_attempts a where a.id=exam_responses.attempt_id and public.is_guardian_of(a.student_id)));
create policy "Guardians view linked learner courses" on public.courses for select to authenticated
using(exists(select 1 from public.enrollments e where e.course_id=courses.id and public.is_guardian_of(e.student_id)));
create policy "Guardians view linked learner exams" on public.exams for select to authenticated
using(exists(select 1 from public.exam_attempts a where a.exam_id=exams.id and public.is_guardian_of(a.student_id)));
create policy "Guardians view linked learner assignments" on public.assignments for select to authenticated
using(exists(select 1 from public.enrollments e where e.course_id=assignments.course_id and public.is_guardian_of(e.student_id)));
