import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { Button, Field, Input, Alert } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { friendlyError } from "../../lib/supabase";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function ForgotPassword() {
  usePageMeta({ title: "Reset your password — Elevate", noIndex: true });

  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error: resetError } = await requestPasswordReset(email);
    setBusy(false);
    // Deliberately show the same confirmation either way — telling a stranger
    // whether an email is registered leaks who our students are.
    if (resetError && !/not found/i.test(resetError.message)) {
      setError(friendlyError(resetError));
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <div className="animate-[fade-up_0.5s_var(--ease-out-quint)] text-center">
        <span className="size-14 rounded-full bg-brand-50 text-brand-600 grid place-items-center mx-auto mb-5">
          <MailCheck size={26} />
        </span>
        <h1 className="text-[26px] mb-3">Check your inbox</h1>
        <p className="text-[14px] text-ink-500 leading-relaxed mb-7">
          If there's an Elevate account for <strong className="text-ink-900">{email}</strong>, we've sent a link to
          reset the password. It expires in an hour.
        </p>
        <Button to="/login" variant="outline" fullWidth>
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-[fade-up_0.5s_var(--ease-out-quint)]">
      <h1 className="text-[28px] mb-2">Reset your password</h1>
      <p className="text-[14px] text-ink-500 mb-7">
        Enter the email you signed up with and we'll send you a link to set a new password.
      </p>

      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}

      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Email" required>
          {(props) => (
            <Input
              {...props}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
            />
          )}
        </Field>
        <Button type="submit" size="lg" fullWidth loading={busy}>
          Send reset link
        </Button>
      </form>

      <p className="text-center text-[13.5px] text-ink-500 mt-7">
        Remembered it?{" "}
        <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
