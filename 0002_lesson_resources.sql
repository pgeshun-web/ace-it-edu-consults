-- Lesson content and downloadable learning resources.
alter table public.lessons
  add column if not exists content text,
  add column if not exists resource_url text,
  add column if not exists resource_name text;

-- Public bucket keeps lesson resources accessible through stable URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'learning-resources',
  'learning-resources',
  true,
  20971520,
  array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/png','image/jpeg','image/webp','video/mp4']
)
on conflict (id) do update set public = true, file_size_limit = 20971520;

create policy "Authenticated users can view learning resources"
on storage.objects for select to authenticated
using (bucket_id = 'learning-resources');

create policy "Staff can upload learning resources"
on storage.objects for insert to authenticated
with check (bucket_id = 'learning-resources' and public.is_staff());

create policy "Staff can update learning resources"
on storage.objects for update to authenticated
using (bucket_id = 'learning-resources' and public.is_staff())
with check (bucket_id = 'learning-resources' and public.is_staff());

create policy "Staff can delete learning resources"
on storage.objects for delete to authenticated
using (bucket_id = 'learning-resources' and public.is_staff());
