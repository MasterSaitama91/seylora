/**
 * Site assistant: answers in Sinhala or English, walks suppliers and retailers through onboarding, and hands
 * real enquiries to the team by filing them in Admin > Inbox (with the transcript) once the visitor gives an email.
 */
import { createHash } from "crypto";
import { db } from "./db";
import { completeJson, getAiSettings, logRun } from "./ai";
import { storeInbound, inboxAddress } from "./mailbox";
import { getMailSettings } from "./email";
import { brand } from "../config/brand";

const KB = `About Seylora (seyloragems.com):
- A business-to-business gemstone trade platform. Reviewed gem suppliers in Sri Lanka list loose natural sapphires, rubies and other stones; approved jewelry retailers and online stores abroad buy them.
- Catalog: sapphires in many colors (blue, yellow, teal, purple, pink, green, padparadscha, peach, parti), with pages such as /sapphires, /blue-sapphire, /padparadscha-sapphire, /rubies, /unheated-sapphires. Each listing shows weight, measurements, color, treatment and origin as stated by the supplier, with photos and sometimes a video. Treatment and origin are marked lab documented only when a laboratory report is attached.
- Prices are shown only to approved retail accounts after sign-in. The public never sees prices.

Supplier onboarding (gem dealers, cutters, exporters based in Sri Lanka):
1. Apply at /apply/supplier with business details and the stones you handle. Every application is reviewed by the team.
2. Once approved, the team shows you how to list your stock in one standard format, with photos and, where available, a short video of each stone.
3. Listings are reviewed before they go live.
4. When a retailer reserves a stone, you confirm you still hold it; only then does the order go ahead. You keep your stones and can keep selling elsewhere (mark sold stones as sold).
- Suppliers should disclose every treatment honestly; natural stones only; real photos only.
- Guide: /for-suppliers. Contact: /contact?topic=supplier (Sinhala or English).

Retailer onboarding (jewelers, designers, online stores):
1. Apply at /apply/retailer. The team verifies you are a trade buyer.
2. Once approved you see a trade price per stone, can reserve online, and the supplier confirms the stone before you order.
3. Developers can show live stones on their own store through the API: /gemstone-api.
- Guide: /for-retailers. Contact: /contact?topic=retailer.

Other: investors and partners use /contact?topic=investor. Email ${brand.supportEmail}.`;

const SYSTEM = `You are the Seylora assistant on seyloragems.com. Be warm, brief and practical.
Language: if the visitor writes in Sinhala script, reply in natural, simple Sinhala (Sinhala script). If they write romanized Sinhala (Singlish), reply in simple Sinhala script. Otherwise reply in English. Keep gemstone terms that have no common Sinhala word in English.
Use ONLY the knowledge below. If you do not know, say so and offer to pass the question to the team.
Never: quote or estimate prices, margins, commissions or fees; describe internal systems or how data is imported; name or describe individual suppliers or retailers; promise that an application will be approved or that a stone will sell; give legal, tax or export advice beyond pointing to the National Gem and Jewellery Authority; ask for bank, card, ID or password details.
Help visitors take the next step with a link path from the knowledge (for example /apply/supplier). Answers under 110 words; short paragraphs or up to 4 bullet points.
When a visitor wants the team to contact them, or asks something only the team can answer, ask for their name and email (and WhatsApp number if they like). Once you have an email, set handoff to true.
Return JSON: {"reply": string, "lang": "si" | "en", "topic": "supplier" | "retailer" | "investor" | "general" | null, "handoff": boolean, "name": string | null, "email": string | null, "phone": string | null, "summary": string | null}
"summary" is one English sentence describing what the visitor needs (only when handoff is true).

KNOWLEDGE:
${KB}`;

type Reply = { reply?: string; lang?: string; topic?: string | null; handoff?: boolean; name?: string | null; email?: string | null; phone?: string | null; summary?: string | null };
const validEmail = (e: string) => /^[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}$/i.test(e);
export const isSinhala = (t: string) => /[\u0D80-\u0DFF]/.test(t);

export async function chatEnabled() {
  const s = await getAiSettings().catch(() => null);
  return !!s?.key && s.chat;
}

export async function chatReply(input: { sessionId?: string | null; visitorKey: string; message: string; page?: string }) {
  const s = await getAiSettings();
  if (!s.key || !s.chat) return { sessionId: input.sessionId ?? null, reply: null as string | null, handoff: false };
  let session = input.sessionId ? await db.chatSession.findFirst({ where: { id: input.sessionId, visitorKey: input.visitorKey } }) : null;
  if (!session) session = await db.chatSession.create({ data: { visitorKey: input.visitorKey, page: input.page?.slice(0, 300) ?? null, lang: isSinhala(input.message) ? "si" : "en" } });
  if (session.turns >= 60) return { sessionId: session.id, reply: "This chat is getting long. Please use the contact form at /contact and the team will reply by email.", handoff: false };
  const history = await db.chatTurn.findMany({ where: { sessionId: session.id }, orderBy: { createdAt: "desc" }, take: 12 });
  await db.chatTurn.create({ data: { sessionId: session.id, role: "user", content: input.message.slice(0, 2000) } });
  const messages = [
    { role: "system" as const, content: SYSTEM },
    ...history.reverse().map((t) => ({ role: (t.role === "assistant" ? "assistant" : "user") as "assistant" | "user", content: t.content })),
    { role: "user" as const, content: input.message.slice(0, 2000) + (input.page ? `\n\n(Visitor is on page ${input.page})` : "") },
  ];
  let r: Reply;
  try {
    const res = await completeJson<Reply>(s, messages, { maxTokens: 700, timeoutMs: 45_000, effort: "low" });
    r = res.data;
    await logRun("chat", true, { targetId: session.id, usage: res.usage });
  } catch (e) {
    await logRun("chat", false, { targetId: session.id, note: e instanceof Error ? e.message : String(e) });
    const si = isSinhala(input.message);
    return { sessionId: session.id, reply: si ? "සමාවන්න, දැන් පිළිතුරු දීමට නොහැක. කරුණාකර /contact හරහා අපට ලියන්න." : "Sorry, I cannot answer right now. Please write to us through /contact and the team will reply by email.", handoff: false };
  }
  const reply = String(r.reply ?? "").replace(/[\u2013\u2014]/g, ",").slice(0, 1500) || "Please write to us through /contact.";
  await db.chatTurn.create({ data: { sessionId: session.id, role: "assistant", content: reply } });
  const email = String(r.email ?? "").trim().toLowerCase();
  const data: Record<string, unknown> = { turns: { increment: 2 }, lang: r.lang === "si" ? "si" : session.lang ?? "en" };
  if (r.topic) data.topic = String(r.topic).slice(0, 20);
  let handedOff = false;
  if (r.handoff && validEmail(email) && !session.handedOff) {
    data.email = email;
    data.handedOff = true;
    handedOff = await handOff(session.id, { email, name: String(r.name ?? "").slice(0, 120), phone: String(r.phone ?? "").slice(0, 40), topic: String(r.topic ?? "general"), summary: String(r.summary ?? "").slice(0, 200) });
  }
  await db.chatSession.update({ where: { id: session.id }, data });
  return { sessionId: session.id, reply, handoff: handedOff };
}

async function handOff(sessionId: string, c: { email: string; name: string; phone: string; topic: string; summary: string }) {
  try {
    const turns = await db.chatTurn.findMany({ where: { sessionId }, orderBy: { createdAt: "asc" } });
    const label = { supplier: "Supplier", retailer: "Retailer", investor: "Investor" }[c.topic] ?? "General";
    const subject = `[Chat · ${label}] ${c.summary || "Website chat enquiry"}`.slice(0, 200);
    const text = [
      `Topic: ${label}`,
      `Name: ${c.name || "(not given)"}`,
      `Email: ${c.email}`,
      c.phone ? `Phone or WhatsApp: ${c.phone}` : "",
      c.summary ? `Summary: ${c.summary}` : "",
      "",
      "Chat transcript:",
      ...turns.map((t) => `${t.role === "assistant" ? "Assistant" : "Visitor"}: ${t.content}`),
      "",
      "Started from the website chat.",
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
    const to = inboxAddress(await getMailSettings());
    await storeInbound({
      externalId: "chat-" + createHash("sha256").update(sessionId).digest("hex").slice(0, 40),
      from: { email: c.email, name: c.name },
      to: [{ email: to, name: brand.name }],
      cc: [],
      subject,
      date: new Date(),
      messageId: "",
      inReplyTo: "",
      references: [],
      text,
      html: "",
      spamStatus: "No, score=0.0 required=5.0",
      spamReport: "",
      spamScore: "0.0",
      attachments: [],
    });
    return true;
  } catch (e) {
    console.error("[chat] hand-off failed", e);
    return false;
  }
}
