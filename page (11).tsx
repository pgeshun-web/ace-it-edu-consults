import Link from "next/link";

export const metadata = {
  title: "Terms of Use | Ace It Edu Consults",
  description: "Terms for using the Ace It Edu Consults website and learning platform.",
};

export default function TermsPage() {
  return <main className="public-home policy-page">
    <header className="public-nav"><Link className="admissions-brand" href="/"><span className="brand-mark">A</span><span><b>ace it</b><small>EDU CONSULTS</small></span></Link><nav><Link href="/admissions">Admissions</Link><Link href="/login">Sign in</Link></nav></header>
    <article className="policy-content">
      <p className="eyebrow">PLATFORM GUIDANCE</p><h1>Terms of use</h1>
      <p className="muted">Last updated: 17 December 2026. This draft must be reviewed and approved by Ace It Edu Consults before public launch.</p>
      <h2>1. Using the platform</h2><p>The platform provides information about educational programmes and, for registered users, access to courses, lessons, assignments, examinations, classroom features and academic records. Use it lawfully and only for its intended educational purposes.</p>
      <h2>2. Accounts</h2><p>Users must provide accurate registration information, keep sign-in credentials private and promptly report suspected unauthorised access. Account roles and permissions are assigned by the platform and its authorised administrators.</p>
      <h2>3. Learning materials</h2><p>Materials made available through the platform are for the learner's educational use unless a different licence is stated. Users must not republish, sell or distribute materials without permission from the rights holder.</p>
      <h2>4. Assessments and academic integrity</h2><p>Learners must complete assessments honestly and follow instructions from their teachers. The institution may review submissions and assessment records in accordance with its academic policies.</p>
      <h2>5. Acceptable conduct</h2><p>Users must not attempt to access another person's account or records, interfere with platform security, upload malicious content, or misuse communication and learning features.</p>
      <h2>6. Availability and accuracy</h2><p>Online services may occasionally be unavailable for maintenance or technical reasons. Public programme descriptions and platform features may change. Formal admission, fees, refunds, grading and attendance are governed by the institution's separately published policies.</p>
      <h2>7. Privacy</h2><p>Use of the platform is also subject to the Privacy Notice. The institution should publish complete privacy and safeguarding procedures before collecting real learner data.</p>
      <h2>8. Contact and institutional details</h2><p><strong>Before publication, complete this section:</strong> add the responsible legal entity's name, business address, monitored contact email and any required complaints or support channels.</p>
      <p className="policy-warning">Launch requirement: this is a starter template, not legal advice. It must be reviewed and adapted to the organisation's actual services, fees, policies and applicable law.</p>
      <Link className="public-text-link" href="/">← Back to Ace It</Link>
    </article>
  </main>;
}
