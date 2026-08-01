import { useCallback, useEffect, useRef, useState } from "react";
import { friendlyError } from "../lib/supabase";

/**
 * Minimal data-fetching hook: run an async function, expose { data, loading,
 * error, reload }. Guards against setting state after unmount and against a
 * slow first request overwriting a fast second one.
 *
 *   const { data: bookings, loading, reload } = useAsync(listMyBookings, []);
 */
export function useAsync(fn, deps = [], { immediate = true, initialData = null, timeoutMs = 20000 } = {}) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  const requestId = useRef(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (...args) => {
      const id = ++requestId.current;
      setLoading(true);
      setError(null);
      try {
        // A request that never settles would leave the page on a skeleton
        // forever — which is exactly what a misconfigured or unreachable
        // backend does. Time out instead, so callers can fall back.
        const result = await withTimeout(fnRef.current(...args), timeoutMs);
        if (mounted.current && id === requestId.current) setData(result);
        return result;
      } catch (e) {
        if (mounted.current && id === requestId.current) setError(friendlyError(e));
        return undefined;
      } finally {
        if (mounted.current && id === requestId.current) setLoading(false);
      }
    },
    [timeoutMs],
  );

  useEffect(() => {
    if (immediate) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, reload: run, setData };
}

/** Rejects if `promise` hasn't settled within `ms`. Pass 0 to disable. */
function withTimeout(promise, ms) {
  if (!ms) return promise;
  let timer;
  return Promise.race([
    Promise.resolve(promise).finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error("That took too long to load. Check your connection and try again.")),
        ms,
      );
    }),
  ]);
}
