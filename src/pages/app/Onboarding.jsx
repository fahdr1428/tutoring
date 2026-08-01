import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, PartyPopper } from "lucide-react";
import { Button, Card, Field, Input, Select, Textarea, useToast } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { updateProfile } from "../../lib/api/profiles";
import { friendlyError } from "../../lib/supabase";
import { browserTimezone } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

const YEAR_GROUPS = ["Year 9", "Year 10", "Year 11", "Year 12", "Year 13", "Undergraduate", "Other"];

/**
 * Three short screens after sign-up. Everything here is optional except the
 * timezone, which we set silently from the browser — getting that wrong means
 * showing someone the wrong lesson time, which is worse than any missing field.
 */
export default function Onboarding() {
  usePageMeta({ title: "Welcome to Elevate", noIndex: true });

  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    year_group: profile?.year_group || "",
    school: profile?.school || "",
    target_grades: profile?.target_grades || "",
    guardian_email: profile?.guardian_email || "",
    bio: profile?.bio || "",
  });

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const finish = async () => {
    setBusy(true);
    try {
      await updateProfile(profile.id, {
        ...form,
        timezone: browserTimezone(),
        onboarded_at: new Date().toISOString(),
      });
      await refreshProfile();
      toast.success("You're all set. Time to book your first session.");
      navigate("/app/book");
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const skip = async () => {
    setBusy(true);
    try {
      await updateProfile(profile.id, { timezone: browserTimezone(), onboarded_at: new Date().toISOString() });
      await refreshProfile();
      navigate("/app");
    } finally {
      setBusy(false);
    }
  };

  const steps = [
    {
      title: "Where are you up to?",
      description: "This tells your tutor what to prepare before your first session.",
      content: (
        <>
          <Field label="Year group">
            {(props) => (
              <Select {...props} value={form.year_group} onChange={update("year_group")}>
                <option value="">Prefer not to say</option>
                {YEAR_GROUPS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="School or college" hint="Optional — helps us understand which specification you're on.">
            {(props) => <Input {...props} value={form.school} onChange={update("school")} placeholder="St Mary's Sixth Form" />}
          </Field>
          <Field label="Target grades" hint="Be ambitious. We'll be honest about what it takes.">
            {(props) => (
              <Input {...props} value={form.target_grades} onChange={update("target_grades")} placeholder="A* in Maths, A in Physics" />
            )}
          </Field>
        </>
      ),
    },
    {
      title: "What do you want to get out of this?",
      description: "A sentence or two is plenty. Your tutor reads this before session one.",
      content: (
        <Field label="Your goals">
          {(props) => (
            <Textarea
              {...props}
              rows={6}
              value={form.bio}
              onChange={update("bio")}
              placeholder="I'm doing Edexcel A-Level Maths and got a C in my mocks. Calculus is the main problem — I can do the mechanical bits but I don't understand what's actually going on…"
            />
          )}
        </Field>
      ),
    },
    {
      title: "Should we keep a parent in the loop?",
      description: "Optional. If you add an address, they'll get a short summary after each session — nothing else.",
      content: (
        <Field label="Parent or guardian email" hint="You can add or remove this any time in Settings.">
          {(props) => (
            <Input
              {...props}
              type="email"
              value={form.guardian_email}
              onChange={update("guardian_email")}
              placeholder="parent@email.com"
            />
          )}
        </Field>
      ),
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div className="max-w-xl mx-auto py-6">
      <div className="flex items-center gap-2 mb-8">
        {steps.map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full flex-1 transition-colors",
              i <= step ? "bg-brand-600" : "bg-ink-200",
            )}
          />
        ))}
      </div>

      <Card className="space-y-5">
        <div>
          <span className="eyebrow mb-3">
            <PartyPopper size={13} /> Step {step + 1} of {steps.length}
          </span>
          <h1 className="text-2xl mt-3 mb-2">{current.title}</h1>
          <p className="text-[14px] text-ink-500 leading-relaxed">{current.description}</p>
        </div>

        <div className="space-y-4">{current.content}</div>

        <div className="flex items-center justify-between pt-3">
          <button onClick={skip} disabled={busy} className="text-[13px] font-semibold text-ink-400 hover:text-ink-700">
            Skip for now
          </button>
          <div className="flex gap-2.5">
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {isLast ? (
              <Button onClick={finish} loading={busy}>
                <Check size={16} /> Finish
              </Button>
            ) : (
              <Button onClick={() => setStep(step + 1)}>
                Continue <ArrowRight size={16} />
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
