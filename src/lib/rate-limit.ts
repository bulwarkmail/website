// A sliding-window limit kept in memory, for the site's few forms. One
// process serves the site, so a restart is the only thing that forgets it.

export type Limiter = {
  /** Counts one use for the key and says whether it is still within the limits. */
  allow(key: string, now: number): boolean;
};

export function createLimiter({
  windowMs,
  perKey,
  total = Infinity,
}: {
  windowMs: number;
  /** How many uses one key gets per window. */
  perKey: number;
  /** A cap for all keys together, so changing keys can't get around the limit. */
  total?: number;
}): Limiter {
  const byKey = new Map<string, number[]>();
  let all: number[] = [];

  return {
    allow(key, now) {
      const fresh = (t: number) => now - t < windowMs;
      all = all.filter(fresh);
      const own = (byKey.get(key) ?? []).filter(fresh);
      if (all.length >= total || own.length >= perKey) {
        byKey.set(key, own);
        return false;
      }
      own.push(now);
      all.push(now);
      byKey.set(key, own);
      if (byKey.size > 5000) {
        for (const [k, times] of byKey) {
          if (!times.some(fresh)) byKey.delete(k);
        }
      }
      return true;
    },
  };
}

/** The address nginx saw. Earlier entries of X-Forwarded-For come from the client. */
export function clientAddress(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  return headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}
