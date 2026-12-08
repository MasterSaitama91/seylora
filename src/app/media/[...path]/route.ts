import { type NextRequest, NextResponse } from "next/server";
import { stat, readFile } from "fs/promises";
import path from "path";
import { MEDIA_ROOT } from "@/lib/media";

const types: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime" };

/** Serves approved media from MEDIA_ROOT (outside the docroot). Paths are validated against traversal. */
export async function GET(_req: NextRequest, { params }: { params: { path: string[] } }) {
  const rel = params.path.join("/");
  if (rel.includes("..") || rel.startsWith("/")) return new NextResponse("Not found", { status: 404 });
  const abs = path.resolve(MEDIA_ROOT, rel);
  if (!abs.startsWith(path.resolve(MEDIA_ROOT) + path.sep)) return new NextResponse("Not found", { status: 404 });
  try {
    const s = await stat(abs);
    if (!s.isFile()) throw new Error();
    const body = await readFile(abs);
    return new NextResponse(body, { headers: { "content-type": types[path.extname(abs).toLowerCase()] ?? "application/octet-stream", "content-length": String(s.size), "cache-control": "public, max-age=31536000, immutable" } });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
