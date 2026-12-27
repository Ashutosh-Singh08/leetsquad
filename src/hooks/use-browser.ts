"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** Current time based on the server's clock, so a wrong device clock doesn't skew countdowns. */
export function useNow(serverNow: string, intervalMs: number): number {
  const base = Date.parse(serverNow);
  const [elapsed, setElapsed] = useState({ base, ms: 0 });

  useEffect(() => {
    const started = performance.now();
    const id = setInterval(() => setElapsed({ base, ms: performance.now() - started }), intervalMs);
    return () => clearInterval(id);
  }, [base, intervalMs]);

  return base + (elapsed.base === base ? elapsed.ms : 0);
}

const subscribeNever = () => () => {};

/** The visitor's timezone; "UTC" while server-rendering. */
export function useBrowserTimezone(): string {
  return useSyncExternalStore(
    subscribeNever,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    () => "UTC",
  );
}

/** The site's own origin; empty while server-rendering. */
export function useOrigin(): string {
  return useSyncExternalStore(
    subscribeNever,
    () => window.location.origin,
    () => "",
  );
}
