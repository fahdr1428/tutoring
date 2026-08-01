import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { Button, Field, Input, Alert } from "../../components/ui";
import { GoogleButton, AuthDivider } from "../../components/auth/GoogleButton";
import { useAuth } from "../../lib/auth";
import { friendlyError, isSupabaseConfigured } from "../../lib/supabase";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function SignIn() {
  usePageMeta({ title: "Sign in — Elevate", noIndex: true });

  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error: signInError } = await signIn(form);
    setBusy(false);
    if (signInError) {
      setError(friendlyError(signInError));
      return;
    }
    navigate(location.state?.from?.pathname || "/app", { replace: true });
  };

  return (
    <div className="animate-[fade-up_0.5s_var(--ease-out-quint)]">
      <h1 className="text-[28px] mb-2">Welcome back</h1>
      <p className="text-[14px] text-ink-500 mb-7">Sign in to your sessions, messages and classroom.</p>

      {!isSupabaseConfigured && (
        <Alert tone="warning" title="Backend not connected" className="mb-5">
          This deployment has no Supabase credentials set, so signing in won't work yet. See DEPLOYMENT.md, step 3.
        </Alert>
      )}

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
              value={form.email}
              onChange={update("email")}
              placeholder="you@email.com"
            />
          )}
        </Field>

        <Field label="Password" required>
          {(props) => (
            <div className="relative">
              <Input
                {...props}
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={form.password}
                onChange={update("password")}
                placeholder="••••••••"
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

        <div className="flex justify-end -mt-1">
          <Link to="/forgot-password" className="text-[12.5px] font-semibold text-brand-600 hover:text-brand-700">
            Forgotten your password?
          </Link>
        </div>

        <Button type="submit" size="lg" fullWidth loading={busy}>
          Sign in
        </Button>
      </form>

      <AuthDivider />
      <GoogleButton label="Sign in with Google" />

      <p className="text-center text-[13.5px] text-ink-500 mt-7">
        New to Elevate?{" "}
        <Link to="/signup" className="font-bold text-brand-600 hover:text-brand-700">
          Create an account
        </Link>
      </p>
    </div>
  );
}
