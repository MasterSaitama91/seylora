import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "crypto";
import { chatEnabled, chatReply, isSinhala } from "@/lib/chatbot";
import { rateLimited } from "@/lib/challenge";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COOKIE = "sy_chat";

/** GET: is the assistant available. POST {message, sessionId?, page?}: one chat turn. */
export async function GET() {
  return NextResponse.json({ enabled: await chatEnabled() });
}

export async function POST(req: NextRequest) {
  let body: { message?: string; sessionId?: string; page?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const message = String(body.message ?? "").trim();
  if (!message || message.length > 1500) return NextResponse.json({ error: "Message must be 1 to 1500 characters" }, { status: 400 });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (rateLimited("chat:" + ip, 40) || rateLimited("chatday:" + ip, 200, 24 * 3_600_000)) {
    return NextResponse.json({ reply: isSinhala(message) ? "ඔබ බොහෝ පණිවිඩ යවා ඇත. කරුණාකර ටික වේලාවකින් නැවත උත්සාහ කරන්න, නැතහොත් /contact හරහා ලියන්න." : "You have sent a lot of messages. Please try again a little later, or write to us through /contact." }, { status: 429 });
  }
  const visitorKey = req.cookies.get(COOKIE)?.value || randomBytes(16).toString("hex");
  try {
    const r = await chatReply({ sessionId: body.sessionId ?? null, visitorKey, message, page: String(body.page ?? "").slice(0, 300) });
    if (!r.reply) return NextResponse.json({ reply: "The assistant is offline right now. Please write to us through /contact and the team will reply by email.", offline: true }, { status: 503 });
    const res = NextResponse.json(r);
    res.cookies.set(COOKIE, visitorKey, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 * 90 });
    return res;
  } catch (e) {
    console.error("[chat]", e);
    return NextResponse.json({ reply: "Something went wrong. Please write to us through /contact." }, { status: 500 });
  }
}
