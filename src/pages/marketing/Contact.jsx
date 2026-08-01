import { useState } from "react";
import { Mail, MapPin, Clock, Send, MessageSquare } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Select, Alert } from "../../components/ui";
import { Section } from "../../components/marketing/blocks";
import { COMPANY, SUBJECTS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

/**
 * There's no transactional email service wired up yet, so rather than pretend
 * to send (and silently lose enquiries), this composes a pre-filled mailto:.
 * Swap `buildMailto` for an Edge Function call when Resend/Postmark is added.
 */
export default function Contact() {
  usePageMeta({
    title: "Contact Elevate",
    description: "Questions about tutoring, pricing or whether we're the right fit? Get in touch — we reply within two hours.",
  });

  const [form, setForm] = useState({ name: "", email: "", subject: "", level: "", message: "" });
  const [sent, setSent] = useState(false);
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    window.location.href = buildMailto(form);
    setSent(true);
  };

  return (
    <>
      <section className="relative pt-28 pb-12 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative text-center max-w-2xl mx-auto">
          <span className="eyebrow mx-auto">Contact</span>
          <h1 className="text-[clamp(2.2rem,5.5vw,3.4rem)] mt-6 mb-5">Ask us anything</h1>
          <p className="text-[16px] text-ink-500 leading-relaxed">
            Not sure which plan fits, or whether we cover your syllabus? Ask. We'd rather tell you we're not the right
            fit than take your money.
          </p>
        </div>
      </section>

      <Section className="pt-4">
        <div className="grid lg:grid-cols-[1fr_380px] gap-8 items-start">
          <Card as="form" onSubmit={submit} className="flex flex-col gap-5">
            {sent && (
              <Alert tone="success" title="Your email client should have opened">
                If nothing happened, email us directly at {COMPANY.email} and we'll pick it up from there.
              </Alert>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Your name" required>
                {(props) => <Input {...props} value={form.name} onChange={update("name")} required placeholder="Alex Bennett" />}
              </Field>
              <Field label="Email" required>
                {(props) => (
                  <Input {...props} type="email" value={form.email} onChange={update("email")} required placeholder="you@email.com" />
                )}
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Subject">
                {(props) => (
                  <Select {...props} value={form.subject} onChange={update("subject")}>
                    <option value="">Choose a subject…</option>
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                    <option value="University applications">University applications</option>
                    <option value="CV & career">CV &amp; career</option>
                    <option value="Something else">Something else</option>
                  </Select>
                )}
              </Field>
              <Field label="Level">
                {(props) => (
                  <Select {...props} value={form.level} onChange={update("level")}>
                    <option value="">Choose a level…</option>
                    {["GCSE", "A-Level", "IB", "Undergraduate", "Not applicable"].map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>

            <Field label="How can we help?" required hint="The more detail you give, the more useful our reply will be.">
              {(props) => (
                <Textarea
                  {...props}
                  rows={6}
                  value={form.message}
                  onChange={update("message")}
                  required
                  placeholder="I'm in Year 12 doing Edexcel A-Level Maths and struggling with differentiation…"
                />
              )}
            </Field>

            <Button type="submit" size="lg" className="w-fit">
              <Send size={16} /> Send message
            </Button>
          </Card>

          <div className="space-y-4">
            <Card className="space-y-4">
              <h2 className="font-display text-lg font-extrabold tracking-tight">Other ways to reach us</h2>
              {[
                { icon: Mail, label: "Email", value: COMPANY.email, href: `mailto:${COMPANY.email}` },
                { icon: MapPin, label: "Based in", value: COMPANY.city },
                { icon: Clock, label: "Typical reply", value: `Within ${COMPANY.responseTime}` },
              ].map((item) => (
                <div key={item.label} className="flex gap-3 items-start">
                  <item.icon size={17} className="text-brand-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-ink-500">{item.label}</p>
                    {item.href ? (
                      <a href={item.href} className="text-[13.5px] font-semibold hover:text-brand-600">
                        {item.value}
                      </a>
                    ) : (
                      <p className="text-[13.5px] font-semibold">{item.value}</p>
                    )}
                  </div>
                </div>
              ))}
            </Card>

            <Card className="bg-brand-50/60 border-brand-100 flex gap-3">
              <MessageSquare size={19} className="text-brand-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-[13px] font-bold mb-1">Already a student?</p>
                <p className="text-[12.5px] text-ink-600 leading-relaxed mb-3">
                  Message your tutor directly from your dashboard — it's faster than email.
                </p>
                <Button to="/app/messages" size="xs" variant="soft">
                  Open messages
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </Section>
    </>
  );
}

function buildMailto({ name, email, subject, level, message }) {
  const lines = [
    `Name: ${name}`,
    `Email: ${email}`,
    subject && `Subject: ${subject}`,
    level && `Level: ${level}`,
    "",
    message,
  ].filter(Boolean);

  return `mailto:${COMPANY.email}?subject=${encodeURIComponent(
    `Enquiry from ${name || "the website"}`,
  )}&body=${encodeURIComponent(lines.join("\n"))}`;
}
