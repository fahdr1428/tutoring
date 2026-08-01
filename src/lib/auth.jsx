import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { supabase, isSupabaseConfigured } from "./supabase";

const AuthContext = createContext(null);

/**
 * Owns the session, the profile row and every auth action.
 *
 * One subtlety worth knowing: Supabase fires onAuthStateChange on every token
 * refresh (roughly hourly). Re-fetching the profile each time causes a visible
 * flicker, so we only reload it when the user id actually changes.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const loadedForUser = useRef(null);

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      loadedForUser.current = null;
      return null;
    }
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) {
      console.error("[Elevate] Could not load profile:", error.message);
      return null;
    }
    setProfile(data);
    loadedForUser.current = userId;
    return data;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        setSession(data.session);
        await loadProfile(data.session?.user?.id);
      })
      .finally(() => active && setLoading(false));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);

      const userId = nextSession?.user?.id ?? null;
      if (userId !== loadedForUser.current) loadProfile(userId);
      if (event === "SIGNED_OUT") setProfile(null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  // A lightweight "I'm here" ping, used for online indicators in chat.
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    const ping = () => supabase.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", userId);
    ping();
    const interval = setInterval(ping, 4 * 60 * 1000);
    return () => clearInterval(interval);
  }, [session?.user?.id]);

  const signUp = useCallback(
    async ({ email, password, fullName, yearGroup }) =>
      supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, year_group: yearGroup },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      }),
    [],
  );

  const signIn = useCallback(
    async ({ email, password }) => supabase.auth.signInWithPassword({ email, password }),
    [],
  );

  const signInWithGoogle = useCallback(
    async () =>
      supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { access_type: "offline", prompt: "consent" },
        },
      }),
    [],
  );

  const requestPasswordReset = useCallback(
    async (email) =>
      supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      }),
    [],
  );

  const updatePassword = useCallback(async (password) => supabase.auth.updateUser({ password }), []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    loadedForUser.current = null;
  }, []);

  const refreshProfile = useCallback(() => loadProfile(session?.user?.id), [loadProfile, session?.user?.id]);

  const value = useMemo(() => {
    const role = profile?.role ?? null;
    return {
      session,
      user: session?.user ?? null,
      profile,
      role,
      isTutor: role === "tutor" || role === "admin",
      isAdmin: role === "admin",
      isOnboarded: Boolean(profile?.onboarded_at),
      loading,
      configured: isSupabaseConfigured,
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
      requestPasswordReset,
      updatePassword,
      refreshProfile,
      setProfile,
    };
  }, [
    session,
    profile,
    loading,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    requestPasswordReset,
    updatePassword,
    refreshProfile,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
