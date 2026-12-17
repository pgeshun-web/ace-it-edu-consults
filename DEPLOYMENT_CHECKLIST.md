# Ace It Edu Consults — production deployment checklist

## Before deploying

- [ ] Create a dedicated Supabase project for production.
- [ ] Apply migrations `0001_initial_schema.sql` through `0008_admissions.sql` in order.
- [ ] Review every Row Level Security policy and test student, teacher, admin, parent and anonymous access separately.
- [ ] Configure Supabase Auth site URL and redirect URLs for the production domain.
- [ ] Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL` in the hosting provider.
- [ ] Never put a Supabase service-role key in a `NEXT_PUBLIC_` variable or browser code.
- [ ] Restrict the `learning-resources` bucket if uploaded materials are not intended to be public. Do not upload confidential student records.
- [ ] Complete and legally review `/privacy` and `/terms`; add the organisation's real legal name and monitored contact details.
- [ ] Set up backups, database monitoring, error reporting and an administrator recovery procedure.
- [ ] Test admissions submission, staff review, sign-up, password recovery, enrolment, assignments, exam submission, parent approval and role restrictions.
- [ ] Configure anti-spam controls for the public admissions form before opening it to the internet.
- [ ] Verify mobile layouts, keyboard navigation and accessible form labels.

## Deploy to Vercel

1. Push the project folder to a private Git repository.
2. Import that repository into Vercel and select the Next.js framework (also configured in `vercel.json`).
3. Add the three environment variables listed above to the Vercel project settings.
4. Deploy and inspect the build logs. Resolve all errors before assigning a domain.
5. Add the chosen domain in Vercel and complete its DNS instructions at the domain registrar.
6. Update the Supabase Auth site URL and allowed redirect URLs to the final HTTPS domain.
7. Run the complete production smoke-test checklist using non-sensitive test accounts.

## Environment variables

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL=https://YOUR-DOMAIN.example
```

`NEXT_PUBLIC_SITE_URL` is used to generate the sitemap and robots metadata. If it is absent, indexing is disabled by the generated robots file.

## Release limitations to resolve before institutional use

- The repository is a deployable starter, not a hosted website. No production Supabase project, domain, hosting account or credentials are bundled.
- The admissions intake needs anti-abuse/rate-limit controls and operational review before public launch.
- The privacy and terms pages are templates and need organisation-specific legal review.
- Verify storage visibility and all RLS policies against the exact production schema.
- Online payment processing, transactional email/SMS, admission document uploads and automatic Google Meet creation are not included.
- A successful local production build and end-to-end tests are required before launch; do not infer them from ZIP integrity or syntax checks.
- [ ] Apply `0009_production_hardening.sql` after migrations 0001-0008.
- [ ] Verify the examination start-time policy by attempting a future `started_at` insert with a learner test account; it must be rejected.
- [ ] Verify teachers cannot select, insert, update or delete fee records; administrator test accounts should retain the intended access.
