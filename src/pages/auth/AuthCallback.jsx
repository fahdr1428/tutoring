import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { Button, LoadingPane, Alert } from "../../components/ui";
import { supabase } from "../../lib/supabase";
import { usePageMeta } from "../../hooks/usePageMeta";

/**
 * Where Google OAuth and email-confirmation links land.
 *
 * supabase-js exchanges the code in the URL for a session automatically
 * (detectSessionInUrl), so all this screen does is wait for that to settle and
 * then route onwards — to onboarding for a brand-new account, or the dashboard.
 */
export default function AuthCallback() {
  usePageMeta({ title: "Signing you in — Elevate", noIndex: true });

  const [params] = useSearchParams();
  const [state, setState] = useState("working"); // working | done | error
  const [destination, setDestination] = useState("/app");
  const [message, setMessage] = useState("");

  useEffect(() => {
    // Supabase reports failures as query params rather than throwing.
    const urlError = params.get("error_description") || params.get("error");
    if (urlError) {
      setMessage(decodeURIComponent(urlError));
      setState("error");
      return;
    }

    let attempts = 0;
    let timer;

    const check = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarded_at")
          .eq("id", data.session.user.id)
          .maybeSingle();
        setDestination(profile?.onboarded_at ? "/app" : "/app/onboarding");
        setState("done");
        return;
      }
      // Give the SDK a moment to finish the code exchange before giving up.
      if (++attempts > 12) {
        setMessage("We couldn't complete the sign-in. The link may have already been used.");
        setState("error");
        return;
      }
      timer = setTimeout(check, 250);
    };

    check();
    return () => clearTimeout(timer);
  }, [params]);

  if (state === "done") return <Navigate to={destination} replace />;

  if (state === "error") {
    return (
      <div className="animate-[fade-up_0.5s_var(--ease-out-quint)]">
        <h1 className="text-[26px] mb-3">We couldn't sign you in</h1>
        <Alert tone="error" className="mb-6">
          {message}
        </Alert>
        <p className="text-[14px] text-ink-500 leading-relaxed mb-6">
          Confirmation links can only be used once and expire after 24 hours. Try signing in directly, or request a new
          link.
        </p>
        <div className="flex flex-col gap-2.5">
          <Button to="/login" size="lg" fullWidth>
            Go to sign in
          </Button>
          <Button to="/forgot-password" size="lg" variant="outline" fullWidth>
            Send a new link
          </Button>
        </div>
      </div>
    );
  }

  return <LoadingPane label="Signing you in…" />;
}
