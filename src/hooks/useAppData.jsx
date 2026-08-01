import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "../lib/auth";
import { getCreditBalance, getMySubscription } from "../lib/api/billing";
import { getUnreadCounts, subscribeToInbox } from "../lib/api/messages";
import { listNotifications, subscribeToNotifications } from "../lib/api/engagement";
import { subscribeToBookings } from "../lib/api/bookings";

/**
 * Everything the signed-in shell needs in one subscription-backed context:
 * credit balance, subscription, unread message counts and notifications.
 *
 * Fetching these once here (rather than per page) keeps the sidebar badges
 * consistent and avoids four components each opening their own realtime channel.
 */
const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const { user, profile } = useAuth();
  const userId = user?.id;

  const [credits, setCredits] = useState(0);
  const [subscription, setSubscription] = useState(null);
  const [unreadByConversation, setUnreadByConversation] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [ready, setReady] = useState(false);

  const refreshBilling = useCallback(async () => {
    if (!userId) return;
    const [balance, sub] = await Promise.allSettled([getCreditBalance(), getMySubscription()]);
    if (balance.status === "fulfilled") setCredits(balance.value);
    if (sub.status === "fulfilled") setSubscription(sub.value);
  }, [userId]);

  const refreshUnread = useCallback(async () => {
    if (!userId) return;
    try {
      setUnreadByConversation(await getUnreadCounts());
    } catch {
      /* badge counts are cosmetic — never break the shell over them */
    }
  }, [userId]);

  const refreshNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      setNotifications(await listNotifications());
    } catch {
      /* non-critical */
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setReady(true);
      return;
    }
    let cancelled = false;
    Promise.all([refreshBilling(), refreshUnread(), refreshNotifications()]).finally(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, refreshBilling, refreshUnread, refreshNotifications]);

  // Live: new messages anywhere → recount; booking changes → recheck credits.
  useEffect(() => {
    if (!userId) return;
    const offInbox = subscribeToInbox(userId, refreshUnread);
    const offBookings = subscribeToBookings(userId, refreshBilling);
    const offNotifications = subscribeToNotifications(userId, (row) =>
      setNotifications((list) => [row, ...list].slice(0, 25)),
    );
    return () => {
      offInbox();
      offBookings();
      offNotifications();
    };
  }, [userId, refreshUnread, refreshBilling]);

  const value = useMemo(() => {
    const totalUnread = Object.values(unreadByConversation).reduce((sum, n) => sum + n, 0);
    return {
      credits,
      subscription,
      unreadByConversation,
      totalUnread,
      notifications,
      unreadNotifications: notifications.filter((n) => !n.read_at).length,
      ready,
      timezone: profile?.timezone || "Europe/London",
      refreshBilling,
      refreshUnread,
      refreshNotifications,
      setNotifications,
    };
  }, [
    credits,
    subscription,
    unreadByConversation,
    notifications,
    ready,
    profile?.timezone,
    refreshBilling,
    refreshUnread,
    refreshNotifications,
  ]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used inside <AppDataProvider>");
  return ctx;
}
