import { Navigate, useParams } from "react-router-dom";
import { Alert } from "../../components/ui";
import { Section } from "../../components/marketing/blocks";
import { COMPANY } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

/**
 * Plain-English terms and privacy policy.
 *
 * These are a starting point written to match how the product actually
 * behaves — they are NOT legal advice. Have a solicitor review them before
 * taking payments at any scale, particularly the sections on under-18s.
 */
const DOCS = {
  terms: {
    title: "Terms of service",
    updated: "1 August 2026",
    sections: [
      {
        h: "1. Who we are",
        p: `${COMPANY.name} provides one-to-one online tutoring, university application support and career coaching. Contact us at ${COMPANY.email}. By creating an account you agree to these terms.`,
      },
      {
        h: "2. Accounts",
        p: "You must give accurate information when you sign up and keep your password to yourself. If you are under 18, a parent or guardian must agree to these terms on your behalf, and we may ask for a guardian email address so session summaries can be shared with them.",
      },
      {
        h: "3. Lesson credits and payment",
        p: "Sessions are paid for with lesson credits. One credit books one session of the length stated on your plan. Monthly plans add credits to your balance at the start of each billing period; one-off purchases add credits immediately. Payments are processed by Stripe — we never see or store your card details. Prices include VAT where applicable.",
      },
      {
        h: "4. Cancellations, refunds and no-shows",
        p: "You may cancel or reschedule a session free of charge up to 24 hours before it starts, and the credit returns to your balance automatically. Inside 24 hours the credit is used, because your tutor has reserved and prepared for that time. If a tutor cancels for any reason, your credit is always returned. If you do not attend and do not tell us, the session counts as taken.",
      },
      {
        h: "5. Cancelling a plan",
        p: "You can cancel a monthly plan at any time from your billing page. It remains active until the end of the period you have already paid for, and any credits in your balance at that point stay usable. We do not refund part-months.",
      },
      {
        h: "6. Conduct during sessions",
        p: "Sessions are for teaching. Recording a session without the consent of everyone in it is not permitted. We may end a session and close an account for abusive behaviour towards a tutor or another student.",
      },
      {
        h: "7. Academic integrity",
        p: "We teach and we give feedback. We do not complete coursework, sit assessments or write personal statements on a student's behalf, and we will decline any request to do so. Work you submit must be your own.",
      },
      {
        h: "8. What we can and cannot promise",
        p: "We commit to preparing properly, turning up on time and being honest about progress. No tutor can guarantee a particular grade or a university offer, and we never will.",
      },
      {
        h: "9. Availability of the service",
        p: "We aim to keep the platform running at all times but cannot guarantee uninterrupted access. If a technical fault on our side prevents a session from happening, the credit is returned.",
      },
      {
        h: "10. Changes to these terms",
        p: "If we change these terms materially we will tell you by email before the change takes effect. Continuing to use the service afterwards means you accept the updated terms.",
      },
      {
        h: "11. Governing law",
        p: "These terms are governed by the law of England and Wales.",
      },
    ],
  },
  privacy: {
    title: "Privacy policy",
    updated: "1 August 2026",
    sections: [
      {
        h: "1. What we collect",
        p: "Your name, email address and (if you provide them) your school, year group, target grades and a guardian email. We also hold the sessions you book, the messages you exchange with your tutor, session notes written by your tutor, and a record of your payments and credits.",
      },
      {
        h: "2. Why we hold it",
        p: "To run your lessons: to show your tutor who they are teaching, to let you and your tutor message each other, to keep a record of what has been covered, and to take payment. We do not sell your data, and we do not use it to train advertising profiles.",
      },
      {
        h: "3. Who can see it",
        p: "Your tutor can see your profile, your sessions with them, your messages with them and your session notes. Other students never can — this is enforced by the database itself, not just hidden in the interface. If you supply a guardian email, session summaries may be sent to it.",
      },
      {
        h: "4. Processors we use",
        p: "Supabase (database, authentication and file storage, hosted in the EU), Daily (live video), Stripe (payments) and Vercel (website hosting). Each holds only what it needs to do its job. Card numbers go directly to Stripe and never reach our servers.",
      },
      {
        h: "5. Video sessions",
        p: "Live video and audio are transmitted through Daily and are not recorded by us. If a session is ever recorded, everyone present will be told at the time and asked to agree first.",
      },
      {
        h: "6. How long we keep it",
        p: "Account and lesson records are kept while your account is open and for six years afterwards, which is how long UK tax law requires us to keep financial records. Messages and session notes are deleted with your account.",
      },
      {
        h: "7. Your rights",
        p: `You can ask for a copy of your data, ask us to correct it, or ask us to delete your account and everything attached to it. Email ${COMPANY.email} and we will respond within 30 days. You can also complain to the Information Commissioner's Office.`,
      },
      {
        h: "8. Students under 18",
        p: "Many of our students are under 18. We collect the minimum we need, we do not send marketing email to under-18s, and a parent or guardian may ask to see or delete their child's data at any time.",
      },
      {
        h: "9. Cookies",
        p: "We use a single essential cookie to keep you signed in. There are no advertising or third-party tracking cookies on this site.",
      },
    ],
  },
};

export default function Legal() {
  const { doc } = useParams();
  const content = DOCS[doc];

  usePageMeta({
    title: content ? `${content.title} — ${COMPANY.name}` : "Legal",
    description: content ? `${content.title} for ${COMPANY.name}.` : undefined,
  });

  if (!content) return <Navigate to="/legal/terms" replace />;

  return (
    <Section className="pt-32 md:pt-40">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-[clamp(2rem,5vw,3rem)] mb-3">{content.title}</h1>
        <p className="text-[13px] text-ink-500 mb-8">Last updated {content.updated}</p>

        <Alert tone="info" className="mb-10">
          These documents describe how Elevate actually works today and are written to be readable. They are a starting
          point, not legal advice — have them reviewed by a solicitor before scaling up.
        </Alert>

        <div className="space-y-8">
          {content.sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-display text-lg font-extrabold tracking-tight mb-2.5">{s.h}</h2>
              <p className="text-[14px] text-ink-500 leading-[1.85]">{s.p}</p>
            </section>
          ))}
        </div>
      </div>
    </Section>
  );
}
