import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Check, MailCheck } from "lucide-react";
import { Button, Field, Input, Select, Alert } from "../../components/ui";
import { GoogleButton, AuthDivider } from "../../components/auth/GoogleButton";
import { useAuth } from "../../lib/auth";
import { friendlyError, isSupabaseConfigured } from "../../lib/supabase";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

const YEAR_GROUPS = ["Year 9", "Year 10", "Year 11", "Year 12", "Year 13", "Undergraduate", "Other"];

/** Simple strength read-out so people don't discover the rule after submitting. */
function passwordChecks(password) {
  return [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "A number or symbol", ok: /[\d\W]/.test(password) },
    { label: "An upper and lower case letter", ok: /[a-z]/.test(password) && /[A-Z]/.test(password) },
  ];
}

export default function SignUp() {
  usePageMeta({ title: "Create your account — Elevate", noIndex: true });

  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const plan = params.get("plan");

  const [form, setForm] = useState({ fullName: "", email: "", password: "", yearGroup: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirmEmail, setConfirmEmail] = useState(null);

  const checks = passwordChecks(form.password);
  const passwordOk = checks.every((c) => c.ok);
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.fullName.trim()) return setError("Please tell us your name.");
    if (!passwordOk) return setError("Please choose a stronger password.");

    setBusy(true);
    const { data, error: signUpError } = await signUp({
      email: form.email,
      password: form.password,
      fullName: form.fullName.trim(),
      yearGroup: form.yearGroup || null,
    });
    setBusy(false);

    if (signUpError) return setError(friendlyError(signUpError));

    // With email confirmation enabled Supabase returns a user but no session.
    if (data?.user && !data.session) {
      setConfirmEmail(form.email);
      return;
    }

    navigate(plan ? `/app/billing?plan=${plan}` : "/app/onboarding", { replace: true });
  };

  if (confirmEmail) {
    return (
      <div className="animate-[fade-up_0.5s_var(--ease-out-quint)] text-center">
        <span className="size-14 rounded-full bg-brand-50 text-brand-600 grid place-items-center mx-auto mb-5">
          <MailCheck size={26} />
        </span>
        <h1 className="text-[26px] mb-3">Check your inbox</h1>
        <p className="text-[14px] text-ink-500 leading-relaxed mb-7">
          We've sent a confirmation link to <strong className="text-ink-900">{confirmEmail}</strong>. Click it and
          you'll land straight in your dashboard.
        </p>
        <Alert tone="info" className="text-left mb-6">
          Nothing there after a minute? Check your spam folder — confirmation emails from new domains often land there
          first.
        </Alert>
        <Button to="/login" variant="outline" fullWidth>
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-[fade-up_0.5s_var(--ease-out-quint)]">
      <h1 className="text-[28px] mb-2">Create your account</h1>
      <p className="text-[14px] text-ink-500 mb-7">
        Free to join. You only pay when you book a lesson.
        {plan && <span className="block mt-1 text-brand-700 font-semibold">We'll set up your {plan} plan next.</span>}
      </p>

      {!isSupabaseConfigured && (
        <Alert tone="warning" title="Backend not connected" className="mb-5">
          This deployment has no Supabase credentials set, so sign-up won't work yet. See DEPLOYMENT.md, step 3.
        </Alert>
      )}

      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}

      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Full name" required>
          {(props) => (
            <Input
              {...props}
              autoComplete="name"
              required
              value={form.fullName}
              onChange={update("fullName")}
              placeholder="Alex Bennett"
            />
          )}
        </Field>

        <Field label="Email" required>
          {(props) => (
            <Input
              {...props}
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={update("email")}
              placeholder="you@email.com"
            />
          )}
        </Field>

        <Field label="Year group" hint="Optional — it helps your tutor pitch the first session right.">
          {(props) => (
            <Select {...props} value={form.yearGroup} onChange={update("yearGroup")}>
              <option value="">Prefer not to say</option>
              {YEAR_GROUPS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field label="Password" required>
          {(props) => (
            <div className="relative">
              <Input
                {...props}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={form.password}
                onChange={update("password")}
                placeholder="Choose a strong password"
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          )}
        </Field>

        {form.password && (
          <ul className="flex flex-col gap-1.5 -mt-1">
            {checks.map((c) => (
              <li
                key={c.label}
                className={cn("flex items-center gap-2 text-[12px]", c.ok ? "text-success" : "text-ink-400")}
              >
                <Check size={13} className={cn(!c.ok && "opacity-30")} />
                {c.label}
              </li>
            ))}
          </ul>
        )}

        <Button type="submit" size="lg" fullWidth loading={busy}>
          Create account
        </Button>

        <p className="text-[11.5px] text-ink-400 leading-relaxed text-center">
          By creating an account you agree to our{" "}
          <Link to="/legal/terms" className="underline hover:text-ink-700">
            terms
          </Link>{" "}
          and{" "}
          <Link to="/legal/privacy" className="underline hover:text-ink-700">
            privacy policy
          </Link>
          . If you're under 18, please check with a parent or guardian first.
        </p>
      </form>

      <AuthDivider />
      <GoogleButton label="Sign up with Google" />

      <p className="text-center text-[13.5px] text-ink-500 mt-7">
        Already have an account?{" "}
        <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
