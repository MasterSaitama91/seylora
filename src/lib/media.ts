import { mkdir, writeFile, stat } from "fs/promises";
import path from "path";
import { createHash } from "crypto";
import { db } from "./db";
import { recomputeAvailability } from "./inventory";

export const MEDIA_ROOT = process.env.MEDIA_ROOT ?? path.join(process.cwd(), "storage", "media");
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
const MAX_PHOTO = 15 * 1024 * 1024;
const MAX_VIDEO = 100 * 1024 * 1024;

const DRIVE_PRIVATE = 'Google Drive file is private. Share the Drive folder as "Anyone with the link" (Viewer); failed media is retried automatically every hour.';
const DRIVE_PAGE = 'Google Drive sent a web page instead of the file (usually the file is private). Share the Drive folder as "Anyone with the link" (Viewer); failed media is retried automatically every hour.';

function isPrivateHost(host: string) {
  return /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
}

/** Google Drive file id from any share, view, open or download link; null for other URLs. */
export function driveFileId(url: string): string | null {
  try {
    const u = new URL(url);
    if (!/^(drive|docs)\.google\.com$|^drive\.usercontent\.google\.com$/.test(u.hostname)) return null;
    const m = u.pathname.match(/\/(?:file\/)?d\/([\w-]{10,})/);
    if (m) return m[1];
    const id = u.searchParams.get("id");
    return id && /^[\w-]{10,}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

/** Content type from the file's magic bytes, for hosts that send application/octet-stream. */
function sniff(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG") return "image/png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (buf.toString("ascii", 4, 8) === "ftyp") return buf.toString("ascii", 8, 10) === "qt" ? "video/quicktime" : "video/mp4";
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm";
  return null;
}

/** Copy one media item into managed storage after MIME/size/SSRF checks. */
export async function importMedia(mediaId: string) {
  const m = await db.gemstoneMedia.findUniqueOrThrow({ where: { id: mediaId } });
  try {
    const src = new URL(m.sourceUrl);
    if (src.protocol !== "https:" || isPrivateHost(src.hostname)) throw new Error("URL must be public https");
    // Any Google Drive link (view, open, uc) is fetched through the direct-download host; confirm=t skips the
    // "can't scan this file for viruses" page Drive shows for large videos.
    const driveId = driveFileId(m.sourceUrl);
    const fetchUrl = driveId ? `https://drive.usercontent.google.com/download?id=${encodeURIComponent(driveId)}&export=download&confirm=t` : m.sourceUrl;
    const res = await fetch(fetchUrl, { redirect: "follow", signal: AbortSignal.timeout(120_000), headers: { "user-agent": "GemstoneSupplyNetwork-Media/1.0" } });
    let finalHost = "";
    try {
      finalHost = new URL(res.url).hostname;
    } catch {
      /* keep empty */
    }
    if (driveId && (finalHost === "accounts.google.com" || res.status === 401 || res.status === 403)) throw new Error(DRIVE_PRIVATE);
    if (!res.ok) throw new Error(driveId && res.status === 404 ? "Google Drive file not found (deleted, or the link is wrong)" : `HTTP ${res.status}`);
    const table = m.kind === "PHOTO" ? PHOTO_TYPES : VIDEO_TYPES;
    const max = m.kind === "PHOTO" ? MAX_PHOTO : MAX_VIDEO;
    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > max) throw new Error(`File is ${(declared / 1048576).toFixed(1)} MB, above the ${max / 1048576} MB limit`);
    let type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (type === "image/jpg") type = "image/jpeg";
    if (driveId && type === "text/html") throw new Error(DRIVE_PAGE);
    const buf = Buffer.from(await res.arrayBuffer());
    if (!table[type]) {
      const sniffed = sniff(buf);
      if (sniffed && table[sniffed]) type = sniffed;
    }
    const ext = table[type];
    if (!ext) throw new Error(`Unsupported content type ${type || "(none)"} for a ${m.kind.toLowerCase()}`);
    if (buf.length > max) throw new Error(`File is ${(buf.length / 1048576).toFixed(1)} MB, above the ${max / 1048576} MB limit`);
    if (buf.length < 1024) throw new Error("File is too small to be a real asset");
    const hash = createHash("sha256").update(buf).digest("hex").slice(0, 32);
    const rel = path.join(m.gemstoneId, `${m.kind.toLowerCase()}-${m.slot}-${hash}.${ext}`);
    await mkdir(path.join(MEDIA_ROOT, m.gemstoneId), { recursive: true });
    await writeFile(path.join(MEDIA_ROOT, rel), buf);
    await db.gemstoneMedia.update({ where: { id: m.id }, data: { storagePath: rel.replace(/\\/g, "/"), mimeType: type, bytes: buf.length, status: "APPROVED", error: null } });
  } catch (e) {
    await db.gemstoneMedia.update({ where: { id: m.id }, data: { status: "FAILED", error: e instanceof Error ? e.message : String(e) } });
  }
}

export async function importGemstoneMedia(gemstoneId: string) {
  const items = await db.gemstoneMedia.findMany({ where: { gemstoneId, status: { in: ["PENDING", "FAILED"] } } });
  for (const m of items) await importMedia(m.id);
  await recomputeAvailability(gemstoneId);
}

export async function mediaFileInfo(rel: string) {
  const safe = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
  const abs = path.join(MEDIA_ROOT, safe);
  if (!abs.startsWith(MEDIA_ROOT)) return null;
  try {
    const s = await stat(abs);
    return s.isFile() ? abs : null;
  } catch {
    return null;
  }
}
