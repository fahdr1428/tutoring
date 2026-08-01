import { useState } from "react";
import { Save, LogOut, Globe, ShieldCheck } from "lucide-react";
import { Button, Card, Field, Input, Select, Textarea, Alert, useToast, ConfirmDialog } from "../../components/ui";
import { PageHeader } from "../../components/app/shared";
import { useAuth } from "../../lib/auth";
import { updateProfile } from "../../lib/api/profiles";
import { friendlyError } from "../../lib/supabase";
import { browserTimezone } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";

const TIMEZONES = [
  "Europe/London",
  "Europe/Dublin",
  "Europe/Paris",
  "Europe/Madrid",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
];

export default function Settings() {
  usePageMeta({ title: "Settings — Elevate", noIndex: true });

  const { profile, isTutor, refreshProfile, signOut, updatePassword } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    full_name: profile?.full_name || "",
    phone: profile?.phone || "",
    timezone: profile?.timezone || browserTimezone(),
    year_group: profile?.year_group || "",
    school: profile?.school || "",
    target_grades: profile?.target_grades || "",
    guardian_email: profile?.guardian_email || "",
    headline: profile?.headline || "",
    bio: profile?.bio || "",
  });
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const browserTz = browserTimezone();

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile(profile.id, form);
      await refreshProfile();
      toast.success("Saved.");
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (password.length < 8) return toast.error("Please use at least 8 characters.");
    setPasswordBusy(true);
    try {
      const { error } = await updatePassword(password);
      if (error) throw error;
      setPassword("");
      toast.success("Password updated.");
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" description="Your details, your timezone and your password." />

      {form.timezone !== browserTz && (
        <Alert tone="warning" title="Timezone mismatch" className="mb-6">
          Your profile says <strong>{form.timezone}</strong> but this device is in <strong>{browserTz}</strong>. Session
          times are shown in your device's timezone, so set this to wherever you actually are.{" "}
          <button
            onClick={() => setForm((f) => ({ ...f, timezone: browserTz }))}
            className="font-bold underline"
          >
            Use {browserTz}
          </button>
        </Alert>
      )}

      <form onSubmit={save} className="space-y-5">
        <Card className="space-y-4">
          <h2 className="font-display text-lg font-extrabold tracking-tight">Your details</h2>

          <Field label="Full name" required>
            {(props) => <Input {...props} value={form.full_name} onChange={update("full_name")} required />}
          </Field>

          <Field label="Email" hint="Contact us if you need to change the email on your account.">
            {(props) => <Input {...props} value={profile?.email || ""} disabled />}
          </Field>

          <Field label="Phone" hint="Optional — only used if we need to reach you urgently about a session.">
            {(props) => <Input {...props} type="tel" value={form.phone} onChange={update("phone")} placeholder="+44 7700 900000" />}
          </Field>

          <Field
            label="Timezone"
            required
            hint="Everything you see — session times, availability, reminders — is shown in this timezone."
          >
            {(props) => (
              <Select {...props} value={form.timezone} onChange={update("timezone")}>
                {[...new Set([browserTz, ...TIMEZONES])].map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                    {tz === browserTz ? " (this device)" : ""}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </Card>

        {isTutor ? (
          <Card className="space-y-4">
            <h2 className="font-display text-lg font-extrabold tracking-tight">Your public profile</h2>
            <Alert tone="info">
              This is what students see on the tutors page. Subjects, rate and availability are managed separately.
            </Alert>
            <Field label="Headline" hint="One line under your name, e.g. 'Founder & Lead Tutor'.">
              {(props) => <Input {...props} value={form.headline} onChange={update("headline")} />}
            </Field>
            <Field label="About you" hint="Two or three sentences. Write like you'd speak to a nervous Year 11.">
              {(props) => <Textarea {...props} rows={6} value={form.bio} onChange={update("bio")} />}
            </Field>
          </Card>
        ) : (
          <Card className="space-y-4">
            <h2 className="font-display text-lg font-extrabold tracking-tight">Your studies</h2>
            <Field label="Year group">
              {(props) => (
                <Select {...props} value={form.year_group} onChange={update("year_group")}>
                  <option value="">Prefer not to say</option>
                  {["Year 9", "Year 10", "Year 11", "Year 12", "Year 13", "Undergraduate", "Other"].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="School or college">
              {(props) => <Input {...props} value={form.school} onChange={update("school")} />}
            </Field>
            <Field label="Target grades">
              {(props) => <Input {...props} value={form.target_grades} onChange={update("target_grades")} />}
            </Field>
            <Field
              label="Parent or guardian email"
              hint="They'll receive a short summary after each session. Leave blank for none."
            >
              {(props) => (
                <Input {...props} type="email" value={form.guardian_email} onChange={update("guardian_email")} />
              )}
            </Field>
            <Field label="What you're working on" hint="Your tutor reads this before sessions.">
              {(props) => <Textarea {...props} rows={4} value={form.bio} onChange={update("bio")} />}
            </Field>
          </Card>
        )}

        <div className="flex justify-end">
          <Button type="submit" loading={busy}>
            <Save size={16} /> Save changes
          </Button>
        </div>
      </form>

      <Card as="form" onSubmit={changePassword} className="space-y-4 mt-5">
        <h2 className="font-display text-lg font-extrabold tracking-tight">Password</h2>
        <Field label="New password" hint="At least 8 characters. You'll stay signed in on this device.">
          {(props) => (
            <Input
              {...props}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          )}
        </Field>
        <div className="flex justify-end">
          <Button type="submit" variant="outline" loading={passwordBusy} disabled={!password}>
            Update password
          </Button>
        </div>
      </Card>

      <Card className="mt-5 space-y-4">
        <h2 className="font-display text-lg font-extrabold tracking-tight">Privacy & account</h2>
        <div className="space-y-3 text-[13px] text-ink-500 leading-relaxed">
          <p className="flex gap-2.5">
            <ShieldCheck size={16} className="text-brand-600 shrink-0 mt-0.5" />
            Only you and your tutor can see your sessions, messages and notes — enforced by the database, not just the
            interface.
          </p>
          <p className="flex gap-2.5">
            <Globe size={16} className="text-brand-600 shrink-0 mt-0.5" />
            Want a copy of your data, or want it deleted? Email us and we'll action it within 30 days.
          </p>
        </div>
        <div className="flex justify-end pt-1">
          <Button variant="dangerSoft" onClick={() => setSignOutOpen(true)}>
            <LogOut size={15} /> Sign out
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        onConfirm={signOut}
        title="Sign out of Elevate?"
        description="You'll need your email and password to get back in."
        confirmLabel="Sign out"
      />
    </div>
  );
}
