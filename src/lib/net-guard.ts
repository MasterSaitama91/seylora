/**
 * Outbound request guard for retailer-supplied URLs (webhooks).
 *
 * Retailers choose where we POST. Without a guard they could point us at
 * localhost, the server's private network or cloud metadata and use our server
 * to reach internal services (SSRF). Rules:
 *  - https only, default port 443 only, no credentials in the URL
 *  - hostnames like localhost / *.local / *.internal are refused
 *  - every resolved address must be public (checked at registration AND at
 *    connect time through a guarded DNS lookup, so a domain cannot be repointed
 *    to a private address after registration)
 *  - redirects are never followed
 */
import dns from "dns";
import net from "net";
import https from "https";

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home", ".corp", ".intranet"];

function ipv4ToInt(ip: string) {
  return ip.split(".").reduce((acc, o) => (acc << 8) + Number(o), 0) >>> 0;
}

const V4_BLOCKS: [string, number][] = [
  ["0.0.0.0", 8], // "this" network
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, cloud metadata
  ["172.16.0.0", 12], // private
  ["192.0.0.0", 24], // IETF protocol assignments
  ["192.0.2.0", 24], // documentation
  ["192.88.99.0", 24], // 6to4 relay
  ["192.168.0.0", 16], // private
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // documentation
  ["203.0.113.0", 24], // documentation
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved + broadcast
];

function v4Blocked(ip: string) {
  const n = ipv4ToInt(ip);
  return V4_BLOCKS.some(([base, bits]) => {
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (n & mask) === (ipv4ToInt(base) & mask);
  });
}

function v6Blocked(ip: string) {
  const a = ip.toLowerCase().replace(/^\[|\]$/g, "");
  if (a === "::" || a === "::1") return true;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(a);
  if (mapped) return v4Blocked(mapped[1]);
  if (/^::ffff:/.test(a)) return true; // hex-form mapped addresses
  const first = parseInt(a.split(":")[0] || "0", 16);
  if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((first & 0xffc0) === 0xfec0) return true; // fec0::/10 site-local (deprecated)
  if ((first & 0xff00) === 0xff00) return true; // multicast
  if (a.startsWith("2001:db8") || a.startsWith("2001:0db8")) return true; // documentation
  if (a.startsWith("64:ff9b:")) return true; // NAT64 can reach IPv4 private space
  if (a.startsWith("2002:")) return true; // 6to4 can embed private IPv4
  return false;
}

export function isBlockedAddress(ip: string) {
  const v = net.isIP(ip);
  if (v === 4) return v4Blocked(ip);
  if (v === 6) return v6Blocked(ip);
  return true;
}

export class UnsafeUrlError extends Error {}

/** Static checks that need no DNS. */
export function checkUrlShape(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new UnsafeUrlError("Webhook URL is not a valid URL");
  }
  if (u.protocol !== "https:") throw new UnsafeUrlError("Webhook URL must use https");
  if (u.username || u.password) throw new UnsafeUrlError("Webhook URL must not contain credentials");
  if (u.port && u.port !== "443") throw new UnsafeUrlError("Webhook URL must use the default https port (443)");
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host === "localhost" || BLOCKED_HOST_SUFFIXES.some((s) => host.endsWith(s))) throw new UnsafeUrlError("Webhook URL must point to a public internet host");
  const bare = host.replace(/^\[|\]$/g, "");
  if (net.isIP(bare)) {
    if (isBlockedAddress(bare)) throw new UnsafeUrlError("Webhook URL must point to a public internet address");
  } else if (!host.includes(".")) {
    throw new UnsafeUrlError("Webhook URL must use a fully qualified public domain");
  }
  return u;
}

/** Full check used when a retailer registers an endpoint: shape + every resolved address is public. */
export async function assertPublicWebhookUrl(raw: string): Promise<URL> {
  const u = checkUrlShape(raw);
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) return u;
  let addrs: dns.LookupAddress[];
  try {
    addrs = await dns.promises.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new UnsafeUrlError("Webhook host does not resolve");
  }
  if (!addrs.length || addrs.some((a) => isBlockedAddress(a.address))) throw new UnsafeUrlError("Webhook URL must point to a public internet address");
  return u;
}

/** DNS lookup that refuses private answers; used for the actual connection so rebinding cannot slip through. */
function guardedLookup(hostname: string, options: dns.LookupOptions, cb: (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void) {
  dns.lookup(hostname, { ...options, all: true, verbatim: true }, (err, addresses) => {
    if (err) return cb(err, "", 0);
    const list = addresses as dns.LookupAddress[];
    if (!list.length || list.some((a) => isBlockedAddress(a.address))) {
      const e = new Error("blocked_private_address") as NodeJS.ErrnoException;
      e.code = "EBLOCKED";
      return cb(e, "", 0);
    }
    if (options.all) return cb(null, list);
    return cb(null, list[0].address, list[0].family);
  });
}

export type SafePostResult = { status: number; ok: boolean } | { blocked: true; error: string } | { error: string };

/** POST JSON to a retailer URL with the guard applied at connect time. Never follows redirects. */
export function safePost(raw: string, headers: Record<string, string>, body: string, timeoutMs = 15_000): Promise<SafePostResult> {
  let u: URL;
  try {
    u = checkUrlShape(raw);
  } catch (e) {
    return Promise.resolve({ blocked: true, error: (e as Error).message });
  }
  const host = u.hostname.replace(/^\[|\]$/g, "");
  return new Promise((resolve) => {
    const req = https.request(
      {
        protocol: "https:",
        hostname: host,
        port: 443,
        path: u.pathname + u.search,
        method: "POST",
        headers: { ...headers, "content-length": Buffer.byteLength(body).toString(), "user-agent": "Seylora-Webhooks/1.0" },
        lookup: guardedLookup as unknown as https.RequestOptions["lookup"],
        timeout: timeoutMs,
      },
      (res) => {
        res.resume(); // drain; we never follow redirects or read bodies
        const status = res.statusCode ?? 0;
        resolve({ status, ok: status >= 200 && status < 300 });
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (e: NodeJS.ErrnoException) => resolve(e.code === "EBLOCKED" ? { blocked: true, error: "Webhook host resolves to a private address" } : { error: String(e.message || e) }));
    req.end(body);
  });
}
