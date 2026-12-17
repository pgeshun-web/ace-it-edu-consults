-- Production hardening for examination timing and financial-record access.
-- Apply after migrations 0001-0008.

-- A learner must not be able to submit a future started_at timestamp to extend
-- an examination. The database remains the authority for the exam clock.
drop policy if exists "Learners start own published exam" on public.exam_attempts;
create policy "Learners start own published exam"
on public.exam_attempts for insert to authenticated
with check (
  student_id = auth.uid()
  and status = 'in_progress'
  and submitted_at is null
  and started_at between now() - interval '30 seconds' and now() + interval '30 seconds'
  and exists (
    select 1
    from public.exams x
    join public.enrollments e on e.course_id = x.course_id
    where x.id = exam_id
      and x.published
      and e.student_id = auth.uid()
  )
);

-- Fee records contain financial information and are restricted to admins.
-- Teachers retain access to class, lesson, timetable and academic workflows.
drop policy if exists "Staff manage fee records" on public.fee_records;
create policy "Administrators manage fee records"
on public.fee_records for all to authenticated
using (public.current_user_role() = 'admin'::public.app_role)
with check (
  public.current_user_role() = 'admin'::public.app_role
  and created_by = auth.uid()
);

-- Keep helper functions unavailable to anonymous callers unless explicitly
-- granted by their owning migration.
revoke all on function public.submit_exam_attempt(uuid) from anon;
revoke all on function public.assign_student_to_class(uuid, uuid) from anon;
