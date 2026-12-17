-- Public admissions intake with private staff-only application records.
-- Run after migrations 0001-0007.
create sequence if not exists public.admission_application_seq;

create table if not exists public.admission_applications (
  id uuid primary key default gen_random_uuid(),
  application_number text unique,
  applicant_name text not null check (char_length(trim(applicant_name)) between 2 and 140),
  applicant_email text not null check (char_length(trim(applicant_email)) <= 254),
  applicant_phone text not null check (char_length(trim(applicant_phone)) between 7 and 35),
  date_of_birth date,
  gender text check (gender is null or gender in ('female','male','prefer_not_to_say')),
  programme text not null check (char_length(trim(programme)) between 2 and 100),
  entry_level text not null check (char_length(trim(entry_level)) between 2 and 40),
  previous_school text,
  guardian_name text not null check (char_length(trim(guardian_name)) between 2 and 140),
  guardian_email text,
  guardian_phone text not null check (char_length(trim(guardian_phone)) between 7 and 35),
  applicant_message text,
  status text not null default 'submitted' check (status in ('submitted','under_review','accepted','waitlisted','declined')),
  staff_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.assign_admission_application_number()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.application_number is null then
    new.application_number := 'ACE-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.admission_application_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists admission_application_number_trigger on public.admission_applications;
create trigger admission_application_number_trigger
before insert on public.admission_applications
for each row execute function public.assign_admission_application_number();

create index if not exists admission_applications_created_idx on public.admission_applications(created_at desc);
create index if not exists admission_applications_status_idx on public.admission_applications(status, created_at desc);

alter table public.admission_applications enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(public.current_user_role() = 'admin'::public.app_role, false)
$$;

-- Applications are submitted through a narrow RPC. The public API cannot read
-- application rows or choose a status, reviewer, or internal note.
grant select, update on public.admission_applications to authenticated;
create policy "Staff review admission applications"
on public.admission_applications for select to authenticated
using (public.is_admin());
create policy "Staff update admission application decisions"
on public.admission_applications for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create or replace function public.submit_admission_application(
  p_applicant_name text,
  p_applicant_email text,
  p_applicant_phone text,
  p_date_of_birth date,
  p_gender text,
  p_programme text,
  p_entry_level text,
  p_previous_school text,
  p_guardian_name text,
  p_guardian_email text,
  p_guardian_phone text,
  p_applicant_message text
)
returns text language plpgsql security definer set search_path=public as $$
declare new_reference text;
begin
  insert into public.admission_applications(
    applicant_name, applicant_email, applicant_phone, date_of_birth, gender,
    programme, entry_level, previous_school, guardian_name, guardian_email,
    guardian_phone, applicant_message
  ) values (
    trim(p_applicant_name), lower(trim(p_applicant_email)), trim(p_applicant_phone),
    p_date_of_birth, nullif(p_gender,''), trim(p_programme), trim(p_entry_level),
    nullif(trim(p_previous_school),''), trim(p_guardian_name),
    nullif(lower(trim(p_guardian_email)),''), trim(p_guardian_phone),
    nullif(trim(p_applicant_message),'')
  ) returning application_number into new_reference;
  return new_reference;
end;
$$;
revoke all on function public.submit_admission_application(text,text,text,date,text,text,text,text,text,text,text,text) from public;
grant execute on function public.submit_admission_application(text,text,text,date,text,text,text,text,text,text,text,text) to anon, authenticated;

-- Keep the application number generator inaccessible as a direct API surface.
revoke all on sequence public.admission_application_seq from public, anon, authenticated;
