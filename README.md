# Ace It Edu Consults

Education and school-management platform built with Next.js 15, TypeScript, Supabase Auth, Postgres and Storage.

## Connected backend

The Supabase project has already been provisioned for this deployment:

- Project reference: `wjcstvqhdqknfahjkhzy`
- Region: London (`eu-west-2`)
- Project URL: `https://wjcstvqhdqknfahjkhzy.supabase.co`
- Database migrations: 0001–0009 applied

Never commit `.env.local`, access tokens, service-role keys, or other secrets. The browser app must use only the Supabase publishable/anon key. Keep service-role credentials server-side only if a future server feature genuinely requires them.

## Local development

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local
```

Set the following in `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://wjcstvqhdqknfahjkhzy.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Then run:

```bash
npm run dev
```

Open http://localhost:3000.

## Production verification

```bash
npm ci
npm run typecheck
npm run lint
npm run build
```

A production build has not yet been certified in this workspace. Run these checks before connecting a production domain.

## Deployment with Vercel

1. Create a **private** GitHub repository named `ace-it-edu-consults` and push this project to its `main` branch.
2. In Vercel, import that GitHub repository into the `pgeshun-6331` team. Framework preset: Next.js; root directory: repository root.
3. Add these environment variables to Preview and Production:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://wjcstvqhdqknfahjkhzy.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the Supabase publishable key (copy it from Supabase API settings; do not commit it)
   - `NEXT_PUBLIC_SITE_URL` = the final HTTPS site URL
4. Deploy a Preview first. Test sign-up, sign-in, course access, enrolment, assignments, timed exams and admissions before promoting to Production.
5. In Supabase Authentication → URL Configuration, set the production Site URL and add the exact Vercel/custom-domain callback URLs to the allowed redirect URLs.
6. Configure a custom domain only after preview verification.

## Database

The nine ordered SQL migrations are in `supabase/migrations/`. They have already been applied to the connected Supabase project. Do not replay them against that project. For a fresh database, apply migrations in numeric order using the Supabase CLI or SQL editor.

## Included workspaces

- Public landing page, registration and login
- Course catalogue, enrolments and lesson resources
- Assignments, learner submissions and teacher grading
- Timed multiple-choice examinations and automatic marking
- Virtual classroom schedule and announcements
- Parent/guardian link requests and learner approval
- School classes, memberships, timetables and fee records
- Admissions application and staff review pages
- Analytics, privacy, terms, sitemap and robots routes

## Launch safeguards

The database has row-level security enabled, but automated security/performance review reported warnings. Review and resolve them before opening public registration. Also test role promotion, RLS access boundaries, admissions spam/rate limiting, storage exposure, backup/restore, email confirmation, and child/student safeguarding and privacy requirements. Public learning-resource URLs are not suitable for confidential student records.

## Repository hygiene

- `.env.local` and all `.env*` files other than `.env.example` are ignored.
- Do not commit `node_modules`, `.next`, deployment tokens, or Supabase service-role keys.
- Keep this repository private while reviewing student-data and security controls.
