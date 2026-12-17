-- Ace It school management foundation. Run after migrations 0001-0006.
create table if not exists public.academic_classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  level text not null,
  academic_year text not null,
  class_teacher_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(name, academic_year)
);

create table if not exists public.class_memberships (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.academic_classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique(class_id, student_id)
);

create table if not exists public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.academic_classes(id) on delete cascade,
  subject text not null,
  teacher_id uuid references public.profiles(id) on delete set null,
  weekday smallint not null check(weekday between 1 and 7),
  starts_at time not null,
  ends_at time not null,
  room text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check(ends_at > starts_at)
);

-- This is a staff-managed fee ledger, not a payment processor or bank integration.
create table if not exists public.fee_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  academic_year text not null,
  term text not null,
  description text not null,
  amount_due numeric(12,2) not null check(amount_due >= 0),
  amount_paid numeric(12,2) not null default 0 check(amount_paid >= 0 and amount_paid <= amount_due),
  due_date date,
  reference_note text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists class_memberships_student_idx on public.class_memberships(student_id);
create index if not exists timetable_class_day_idx on public.timetable_entries(class_id, weekday, starts_at);
create index if not exists fee_records_student_idx on public.fee_records(student_id, academic_year, term);

alter table public.academic_classes enable row level security;
alter table public.class_memberships enable row level security;
alter table public.timetable_entries enable row level security;
alter table public.fee_records enable row level security;

create policy "Staff manage academic classes" on public.academic_classes
for all to authenticated using(public.is_staff()) with check(public.is_staff());
create policy "Learners view their assigned class details" on public.academic_classes
for select to authenticated using(exists(
  select 1 from public.class_memberships m where m.class_id=academic_classes.id and m.student_id=auth.uid()
));
create policy "Learners see own class memberships" on public.class_memberships
for select to authenticated using(student_id=auth.uid() or public.is_staff());
create policy "Staff manage class memberships" on public.class_memberships
for all to authenticated using(public.is_staff()) with check(public.is_staff());
create policy "Class members and staff view timetable" on public.timetable_entries
for select to authenticated using(public.is_staff() or exists(
  select 1 from public.class_memberships m where m.class_id=timetable_entries.class_id and m.student_id=auth.uid()
));
create policy "Staff manage timetable" on public.timetable_entries
for all to authenticated using(public.is_staff()) with check(public.is_staff());
create policy "Staff manage fee records" on public.fee_records
for all to authenticated using(public.is_staff()) with check(public.is_staff() and created_by=auth.uid());

-- Staff-only RPC ensures a class assignment cannot be forged by a learner.
create or replace function public.assign_student_to_class(p_class_id uuid, p_student_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_staff() then raise exception 'Staff access required'; end if;
  if not exists(select 1 from public.profiles where id=p_student_id and role='student' and coalesce(account_type,'student')='student') then
    raise exception 'A valid student account is required';
  end if;
  insert into public.class_memberships(class_id,student_id) values(p_class_id,p_student_id)
  on conflict(class_id,student_id) do nothing;
end; $$;
revoke all on function public.assign_student_to_class(uuid,uuid) from public;
grant execute on function public.assign_student_to_class(uuid,uuid) to authenticated;
