"use server";
import { headers } from "next/headers";
import { createHash } from "crypto";
import { inboxAddress, storeInbound } from "@/lib/mailbox";
import { getMailSettings } from "@/lib/email";
import { checkChallenge, newChallenge, rateLimited } from "@/lib/challenge";
import { brand } from "@/config/brand";

const TOPICS = { general: "General", supplier: "Supplier", retailer: "Retailer", investor: "Investor" } as const;
type Topic = keyof typeof TOPICS;
export type ContactState = { ok: boolean; error?: string; field?: string; question?: string; token?: string };

const SPAM_WORDS = /\b(seo services|backlinks?|guest post|casino|crypto ?currency|bitcoin investment|forex signals|loan offer|viagra|cialis|web ?design services|rank your website|increase your traffic)\b/i;
const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? "").replace(/\r\n?/g, "\n").trim().slice(0, max);
const validEmail = (e: string) => /^[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}$/i.test(e);

/** Contact form: spam checks, then the message is filed in Admin > Inbox as a conversation with the sender. */
export async function submitContact(_prev: ContactState, fd: FormData): Promise<ContactState> {
  const retry = (error: string, field?: string): ContactState => ({ ok: false, error, field, ...newChallenge() });
  // Honeypot: real people never see this field. Pretend success so bots learn nothing.
  if (clean(fd.get("website"), 200)) return { ok: true };

  const h = headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  if (rateLimited("contact:" + ip, 5)) return retry("Too many messages from this connection. Please try again in an hour, or email " + brand.supportEmail + ".");

  const topicRaw = clean(fd.get("topic"), 20) as Topic;
  const topic: Topic = topicRaw in TOPICS ? topicRaw : "general";
  const name = clean(fd.get("name"), 120);
  const email = clean(fd.get("email"), 190).toLowerCase();
  const company = clean(fd.get("company"), 160);
  const country = clean(fd.get("country"), 80);
  const phone = clean(fd.get("phone"), 40);
  const subject = clean(fd.get("subject"), 160);
  const message = clean(fd.get("message"), 6000);
  const stone = clean(fd.get("stone"), 40).replace(/[^A-Za-z0-9-]/g, "");

  if (name.length < 2) return retry("Please tell us your name.", "name");
  if (!validEmail(email)) return retry("Please enter a valid email address so we can reply.", "email");
  if (message.length < 10) return retry("Please write a little more about what you need.", "message");

  const check = checkChallenge(clean(fd.get("token"), 200), clean(fd.get("answer"), 20));
  if (check === "wrong") return retry("That answer to the check question was not right. Please try the new question.", "answer");
  if (check === "too-fast") return retry("That was very fast. Please check the form and send again.", "answer");
  if (check !== "ok") return retry("The form expired. Please answer the new check question and send again.", "answer");

  const links = (message.match(/https?:\/\//gi) ?? []).length;
  const spammy = links > 3 || SPAM_WORDS.test(message + " " + subject);

  const label = TOPICS[topic];
  const subj = `[${label}] ${subject || message.split("\n")[0].slice(0, 70)}`;
  const lines = [`Topic: ${label}`, `Name: ${name}`, `Email: ${email}`];
  if (company) lines.push(`Company: ${company}`);
  if (country) lines.push(`Country: ${country}`);
  if (phone) lines.push(`Phone or WhatsApp: ${phone}`);
  if (stone) lines.push(`About listing: ${stone}`);
  lines.push("", message, "", `Sent from the contact form on ${brand.domain.replace(/^https?:\/\//, "")}.`);

  try {
    const to = inboxAddress(await getMailSettings());
    await storeInbound({
      externalId: "form-" + createHash("sha256").update(`${email}|${subj}|${message}|${Math.floor(Date.now() / 600_000)}`).digest("hex").slice(0, 40),
      from: { email, name },
      to: [{ email: to, name: brand.name }],
      cc: [],
      subject: subj,
      date: new Date(),
      messageId: "",
      inReplyTo: "",
      references: [],
      text: lines.join("\n"),
      html: "",
      spamStatus: spammy ? "Yes, score=9.0 required=5.0 tests=CONTACT_FORM_HEURISTIC" : "No, score=0.0 required=5.0",
      spamReport: "",
      spamScore: spammy ? "9.0" : "0.0",
      attachments: [],
    });
  } catch (e) {
    console.error("[contact] store failed", e);
    return retry("Something went wrong on our side. Please try again, or email " + brand.supportEmail + ".");
  }
  return { ok: true };
}
