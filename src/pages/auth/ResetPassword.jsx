import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ShieldCheck } from "lucide-react";
import { Button, Field, Input, Alert, LoadingPane } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { supabase, friendlyError } from "../../lib/supabase";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

/**
 * Landing page for the "reset password" email link. Supabase turns the link
 * into a temporary session (PKCE, handled by detectSessionInUrl), so by the
 * time this mounts the user is briefly authenticated and can set a new
 * password. If they arrive without that session, the link has expired.
 */
export default function ResetPassword() {
  usePageMeta({ title: "Choose a new password — Elevate", noIndex: true });

  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setHasSession(Boolean(data.session));
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const strongEnough = password.length >= 8 && /[\d\W]/.test(password);
  const matches = password && password === confirm;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!strongEnough) return setError("Please use at least 8 characters, including a number or symbol.");
    if (!matches) return setError("The two passwords don't match.");

    setBusy(true);
    const { error: updateError } = await updatePassword(password);
    setBusy(false);
    if (updateError) return setError(friendlyError(updateError));

    setDone(true);
    setTimeout(() => navigate("/app", { replace: true }), 1600);
  };

  if (checking) return <LoadingPane label="Checking your link…" />;

  if (!hasSession) {
    return (
      <div className="animate-[fade-up_0.5s_var(--ease-out-quint)]">
        <h1 className="text-[26px] mb-3">That link has expired</h1>
        <p className="text-[14px] text-ink-500 leading-relaxed mb-7">
          Password reset links are valid for one hour and can only be used once. Request a fresh one and it'll be with
          you in a moment.
        </p>
        <Button to="/forgot-password" size="lg" fullWidth>
          Send a new link
        </Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="animate-[fade-up_0.5s_var(--ease-out-quint)] text-center">
        <span className="size-14 rounded-full bg-success-soft text-success grid place-items-center mx-auto mb-5">
          <ShieldCheck size={26} />
        </span>
        <h1 className="text-[26px] mb-3">Password updated</h1>
        <p className="text-[14px] text-ink-500">Taking you to your dashboard…</p>
      </div>
    );
  }

  return (
    <div className="animate-[fade-up_0.5s_var(--ease-out-quint)]">
      <h1 className="text-[28px] mb-2">Choose a new password</h1>
      <p className="text-[14px] text-ink-500 mb-7">Make it something you haven't used elsewhere.</p>

      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}

      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="New password" required>
          {(props) => (
            <Input
              {...props}
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          )}
        </Field>
        <Field label="Confirm new password" required>
          {(props) => (
            <Input
              {...props}
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
            />
          )}
        </Field>

        {password && (
          <ul className="flex flex-col gap-1.5 -mt-1">
            {[
              { label: "At least 8 characters, with a number or symbol", ok: strongEnough },
              { label: "Both fields match", ok: Boolean(matches) },
            ].map((c) => (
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
          Save new password
        </Button>
      </form>

      <p className="text-center text-[13.5px] text-ink-500 mt-7">
        <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
