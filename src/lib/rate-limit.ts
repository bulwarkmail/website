import { isIPv6 } from "node:net";

// A sliding-window limit kept in memory, for the site's few forms. One
// process serves the site, so a restart is the only thing that forgets it.

/** Keys remembered at once. Beyond it the ones used longest ago are forgotten. */
const MAX_KEYS = 5000;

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
      // Last in the map: the first keys are the ones used longest ago.
      byKey.delete(key);
      byKey.set(key, own);
      for (const k of byKey.keys()) {
        if (byKey.size <= MAX_KEYS) break;
        byKey.delete(k);
      }
      return true;
    },
  };
}

/** The eight groups of an IPv6 address, or null for anything else. An IPv4 address written as IPv6 is not one. */
function ipv6Groups(address: string): string[] | null {
  const plain = address.replace(/%.*$/, "");
  if (!isIPv6(plain)) return null;
  // The URL parser writes every form of an address the same way, without dots.
  const [head, tail] = new URL(`http://[${plain}]`).hostname.slice(1, -1).split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  return tail === undefined ? start : [...start, ...Array<string>(8 - start.length - end.length).fill("0"), ...end];
}

/**
 * The network of an address, as the limits count it. A provider gives each
 * customer at least a /64 of IPv6 addresses and often a /48, so `bits` of the
 * address say who it is. An IPv4 address counts by itself.
 */
export function networkOf(address: string, bits: 48 | 64 = 64): string {
  const groups = ipv6Groups(address);
  if (!groups) return address;
  if (groups.slice(0, 5).every((g) => g === "0") && groups[5] === "ffff") {
    return groups.slice(6).flatMap((g) => [parseInt(g, 16) >> 8, parseInt(g, 16) & 255]).join(".");
  }
  return `${groups.slice(0, bits / 16).join(":")}::/${bits}`;
}

/** The address nginx saw: the last entry of X-Forwarded-For, which nginx adds itself. Earlier entries come from the client. */
export function clientAddress(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").pop()?.trim() || headers.get("x-real-ip")?.trim() || "unknown";
}
