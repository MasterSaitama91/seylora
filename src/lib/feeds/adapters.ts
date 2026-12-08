import Papa from "papaparse";
import { readFile } from "fs/promises";
import path from "path";
import { createHash } from "crypto";
import type { SupplierFeed } from "@prisma/client";
import type { RawRow } from "./contract";

export type FetchResult = { rows: RawRow[]; headers: string[]; sourceHash: string; fetchedAt: Date; note?: string };

const MAX_BYTES = 8 * 1024 * 1024;

function isPrivateHost(host: string) {
  return /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[::1\]|::1)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
}

/** SSRF-guarded HTTPS fetch of text content. */
export async function safeFetchText(url: string, accept = "text/csv,text/plain,*/*"): Promise<string> {
  const u = new URL(url);
  if (u.protocol !== "https:") throw new Error("Only https:// sources are allowed");
  if (isPrivateHost(u.hostname)) throw new Error("Private network sources are not allowed");
  const res = await fetch(url, { headers: { accept, "user-agent": "GemstoneSupplyNetwork-Importer/1.0" }, redirect: "follow", signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Source returned HTTP ${res.status}`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) throw new Error("Source exceeds 8 MB limit");
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error("Source exceeds 8 MB limit");
  return text;
}

export function parseCsv(text: string): { rows: RawRow[]; headers: string[] } {
  const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: "greedy", transformHeader: (h) => h.trim().toLowerCase() });
  if (parsed.errors.length && parsed.data.length === 0) throw new Error(`CSV parse failed: ${parsed.errors[0].message}`);
  const headers = parsed.meta.fields ?? [];
  const rows = parsed.data.map((r) => {
    const out: RawRow = {};
    for (const h of headers) out[h] = (r[h] ?? "").toString();
    return out;
  });
  return { rows, headers };
}

export function sheetCsvExportUrl(sheetId: string, tabName?: string | null) {
  const base = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:csv`;
  return tabName ? `${base}&sheet=${encodeURIComponent(tabName)}` : base;
}

async function fetchGoogleSheet(feed: SupplierFeed): Promise<string> {
  if (!feed.sheetId) throw new Error("Feed has no sheetId");
  const sa = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (sa) {
    // Service-account path (read-only scope). Uses Google's REST API with a JWT bearer token.
    const token = await serviceAccountToken(JSON.parse(sa));
    const range = encodeURIComponent(`${feed.tabName ?? "Inventory"}`);
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${feed.sheetId}/values/${range}?valueRenderOption=UNFORMATTED_VALUE`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Sheets API HTTP ${res.status}. Is the sheet shared with the service account?`);
    const json = (await res.json()) as { values?: (string | number)[][] };
    const values = json.values ?? [];
    return Papa.unparse(values.map((r) => r.map((c) => (c ?? "").toString())));
  }
  // Fallback: the sheet must be shared "anyone with the link can VIEW" (never edit).
  return safeFetchText(sheetCsvExportUrl(feed.sheetId, feed.tabName));
}

async function serviceAccountToken(sa: { client_email: string; private_key: string }) {
  const { SignJWT, importPKCS8 } = await import("jose");
  const key = await importPKCS8(sa.private_key, "RS256");
  const jwt = await new SignJWT({ scope: "https://www.googleapis.com/auth/spreadsheets.readonly" })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(sa.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(key);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  if (!res.ok) throw new Error("Service account token exchange failed");
  return ((await res.json()) as { access_token: string }).access_token;
}

export async function fetchFeed(feed: SupplierFeed): Promise<FetchResult> {
  let text: string;
  let note: string | undefined;
  switch (feed.sourceType) {
    case "CSV_URL":
      if (!feed.sourceUrl) throw new Error("Feed has no sourceUrl");
      text = await safeFetchText(feed.sourceUrl);
      break;
    case "GOOGLE_SHEET":
      text = await fetchGoogleSheet(feed);
      break;
    case "FIXTURE": {
      const file = path.join(process.cwd(), "fixtures", path.basename(feed.sourceUrl ?? "demo-supplier.csv"));
      text = await readFile(file, "utf8");
      note = "DEMO fixture data (local development adapter)";
      break;
    }
    default:
      throw new Error(`Unsupported source type ${feed.sourceType}`);
  }
  const { rows, headers } = parseCsv(text);
  return { rows, headers, sourceHash: createHash("sha256").update(text).digest("hex"), fetchedAt: new Date(), note };
}
