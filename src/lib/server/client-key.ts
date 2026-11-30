import { isIP } from "node:net";

interface HeaderReader {
  get(name: string): string | null;
}

/**
 * Rate-limit key for the caller.
 *
 * Trusts proxy headers set by the hosting platform (Vercel sets and
 * overwrites these). On a host that does not, clients could spoof them;
 * see README "Rate limiting".
 *
 * IPv6 addresses are grouped by /64, because one user or bot usually
 * controls a whole /64 and could otherwise rotate addresses freely.
 */
export function clientKeyFromHeaders(headers: HeaderReader): string {
  const candidates = [
    headers.get("x-vercel-forwarded-for")?.split(",")[0],
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const raw of candidates) {
    const ip = raw?.trim();
    if (!ip) continue;
    const version = isIP(ip);
    if (version === 4) return `ip4:${ip}`;
    if (version === 6) return `ip6:${ipv6Prefix64(ip)}`;
  }
  return "unknown";
}

/** First four hextets (the /64 network) of an IPv6 address, fully expanded. */
export function ipv6Prefix64(address: string): string {
  const withoutZone = address.split("%")[0] ?? address;
  // IPv4-mapped (::ffff:1.2.3.4) — treat as the IPv4 address.
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(withoutZone);
  if (mapped?.[1]) return `v4:${mapped[1]}`;

  const [head = "", tail] = withoutZone.split("::");
  const headParts = head ? head.split(":") : [];
  const tailParts = tail !== undefined && tail !== "" ? tail.split(":") : [];
  const missing = tail === undefined ? 0 : 8 - headParts.length - tailParts.length;
  const full = [...headParts, ...Array<string>(Math.max(0, missing)).fill("0"), ...tailParts];
  return full
    .slice(0, 4)
    .map((part) => part.toLowerCase().padStart(4, "0"))
    .join(":");
}
