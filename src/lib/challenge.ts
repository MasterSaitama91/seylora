import { createHmac, randomBytes, randomInt, timingSafeEqual } from "crypto";

/**
 * Stateless spam check for public forms: a small sum written in words, signed with SESSION_SECRET.
 * The token carries the time it was issued, so a form posted in under 3 seconds or after 2 hours is refused,
 * and each token works once per server process.
 */
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const used = new Map<string, number>();
const sign = (s: string) => createHmac("sha256", (process.env.SESSION_SECRET ?? "dev-secret") + ":form-challenge").update(s).digest("base64url");

export function newChallenge() {
  const a = randomInt(2, 10);
  const b = randomInt(1, 10);
  const payload = `${Date.now()}.${randomBytes(6).toString("base64url")}`;
  return { question: `What is ${WORDS[a]} plus ${WORDS[b]}?`, token: `${payload}.${sign(`${payload}.${a + b}`)}` };
}

export type ChallengeResult = "ok" | "wrong" | "expired" | "too-fast" | "reused";

export function checkChallenge(token: string, answer: string): ChallengeResult {
  const [ts, nonce, sig] = String(token ?? "").split(".");
  if (!ts || !nonce || !sig) return "expired";
  const age = Date.now() - Number(ts);
  if (!Number.isFinite(age) || age > 2 * 3_600_000) return "expired";
  if (age < 3000) return "too-fast";
  const raw = String(answer ?? "").trim().toLowerCase();
  const n = /^\d{1,2}$/.test(raw) ? Number(raw) : WORDS.indexOf(raw);
  if (n < 0) return "wrong";
  const want = Buffer.from(sign(`${ts}.${nonce}.${n}`));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return "wrong";
  const now = Date.now();
  for (const [k, t] of used) if (now - t > 2 * 3_600_000) used.delete(k);
  if (used.has(nonce)) return "reused";
  used.set(nonce, now);
  return "ok";
}

/** Small in-memory rate limit per key (IP): at most `max` hits per window. */
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max = 5, windowMs = 3_600_000) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) { hits.set(key, list); return true; }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return false;
}
