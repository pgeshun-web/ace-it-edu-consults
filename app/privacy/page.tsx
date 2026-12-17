import Link from "next/link";

export const metadata = {
  title: "Privacy Notice | Ace It Edu Consults",
  description: "How Ace It Edu Consults handles information submitted through its learning platform and admissions forms.",
};

export default function PrivacyPage() {
  return <main className="public-home policy-page">
    <header className="public-nav"><Link className="admissions-brand" href="/"><span className="brand-mark">A</span><span><b>ace it</b><small>EDU CONSULTS</small></span></Link><nav><Link href="/admissions">Admissions</Link><Link href="/login">Sign in</Link></nav></header>
    <article className="policy-content">
      <p className="eyebrow">YOUR INFORMATION</p><h1>Privacy notice</h1>
      <p className="muted">Last updated: 17 December 2026. This page is a publication template and must be reviewed and completed by Ace It Edu Consults before the platform collects real learner information.</p>
      <h2>1. Information we may collect</h2><p>Depending on the services you use, the platform may process account details, contact information, admissions application details, course enrolments, lesson activity, assignment submissions, examination results, attendance records and parent or guardian connection requests.</p>
      <h2>2. Why information is used</h2><p>Information is used to administer applications and accounts, provide lessons and assessments, record academic progress, support communication between authorised learners, guardians and staff, and maintain the security of the platform.</p>
      <h2>3. Access and sharing</h2><p>Access should be limited according to account role and legitimate educational responsibilities. Parent or guardian access to a learner's academic information is subject to the learner connection and approval workflow provided by the platform. Information should not be sold or disclosed for unrelated advertising.</p>
      <h2>4. Storage and security</h2><p>The platform uses Supabase for authentication and database services. Ace It Edu Consults must configure access controls, storage permissions, backups and administrator access appropriately. No online service can guarantee absolute security.</p>
      <h2>5. Retention and requests</h2><p>Information should be retained only for as long as needed for the stated educational and administrative purposes, subject to applicable recordkeeping obligations. Add a monitored contact address and a process for access, correction and deletion requests before launch.</p>
      <h2>6. Children and guardian information</h2><p>Because learners may be minors, the institution should establish appropriate parent or guardian notices, consent and verification procedures before collecting or sharing personal information. Do not upload confidential records to public storage locations.</p>
      <h2>7. Contact and responsible organisation</h2><p><strong>Before publication, complete this section:</strong> identify the legal entity responsible for the platform, its postal or business address, a monitored privacy contact email and the process for submitting privacy requests.</p>
      <h2>8. Changes</h2><p>This notice may be updated when the platform or its data practices change. The effective date should be updated whenever a revised notice is published.</p>
      <p className="policy-warning">Launch requirement: this template is not legal advice and is not a substitute for a privacy notice reviewed against the organisation's actual practices and applicable law.</p>
      <Link className="public-text-link" href="/">← Back to Ace It</Link>
    </article>
  </main>;
}
