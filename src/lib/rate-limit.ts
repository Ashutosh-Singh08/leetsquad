const windows = new Map<string, { count: number; resetsAt: number }>();

/**
 * Fixed-window limiter held in memory, so limits are per server process.
 * Returns false once `key` has been used `limit` times within `windowMs`.
 */
export function allowRequest(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (windows.size > 10_000) {
    for (const [k, w] of windows) if (w.resetsAt <= now) windows.delete(k);
  }
  const current = windows.get(key);
  if (!current || current.resetsAt <= now) {
    windows.set(key, { count: 1, resetsAt: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}
