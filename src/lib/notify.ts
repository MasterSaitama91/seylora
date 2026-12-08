/**
 * Business notifications. Every function is fire-and-forget safe: it never throws, so callers can
 * "void notifyX(...)" after their own transaction has committed.
 * Reservations and orders email the supplier, the platform admins and the retailer that made them.
 * Sandbox (DEMO) holds and orders only email the retailer, with a [Sandbox] subject prefix.
 * Supplier emails never contain retailer identity or sell prices; retailer emails never contain supplier identity.
 */
import { db } from "./db";
import { brand } from "../config/brand";
import { sendMail, renderEmail, siteUrl, getMailSettings } from "./email";

type Rows = [string, string][];

function safe(label: string, fn: () => Promise<unknown>): Promise<void> {
  return fn().then(
    () => undefined,
    (e) => { console.error("[notify] " + label + " failed", e); },
  );
}

const usd = (v: unknown) => "US$" + Number(v ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const utc = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "not set");

function gemDesc(g: { caratWeight: unknown; colorDescription: string | null; color: string | null; shape: string | null; gemstoneType: string }) {
  return [g.caratWeight ? Number(g.caratWeight).toFixed(2) + " ct" : null, g.colorDescription?.replace(/^gemstone_\s*/i, "").replace(/_/g, " ") || g.color, g.shape, g.gemstoneType].filter(Boolean).join(" ");
}

async function orgRecipients(orgId: string): Promise<string[]> {
  const org = await db.organization.findUnique({ where: { id: orgId }, include: { memberships: { include: { user: true } } } });
  if (!org) return [];
  const members = org.memberships.filter((m) => m.role === "OWNER" || m.role === "ADMIN").map((m) => m.user.email);
  return Array.from(new Set([org.contactEmail ?? "", ...members].filter(Boolean)));
}

const SB = (sandbox: boolean, subject: string) => (sandbox ? "[Sandbox] " + subject : subject);
const SB_NOTE = { note: "Sandbox: this is a test reservation on a DEMO stone. No real supplier was contacted and nothing will ship." };

async function admins(): Promise<string[]> {
  return (await getMailSettings()).adminTo;
}

/* ---------- Applications and approvals ---------- */

export function notifyApplicationReceived(orgId: string) {
  return safe("application.received", async () => {
    const org = await db.organization.findUnique({ where: { id: orgId } });
    if (!org) return;
    const supplier = org.type === "SUPPLIER";
    const kind = supplier ? "supplier" : "retailer";
    const where = [org.city, org.country].filter(Boolean).join(", ") || "Not stated";
    const applicant = renderEmail({
      title: "We received your " + kind + " application",
      intro: "Hi " + (org.contactName || "there") + ", thank you for applying to " + brand.name + ". Every application is reviewed by a person, and we will email you as soon as there is a decision.",
      blocks: [
        { rows: [["Business", org.name], ["Location", where], ["Application", supplier ? "Gemstone supplier" : "Retailer / trade buyer"]] },
        { p: supplier ? "While you wait, you can sign in and prepare your inventory sheet from our template. Publishing switches on after approval." : "While you wait, you can sign in and read the API documentation. Trade prices and reservations switch on after approval." },
      ],
      cta: { label: "Sign in", url: siteUrl("/login") },
    });
    await sendMail({ to: await orgRecipients(org.id), subject: "Application received: " + org.name, html: applicant.html, text: applicant.text, tag: "application-received" });

    const rows: Rows = [
      ["Business", org.name],
      ["Type", supplier ? "Supplier" : "Retailer"],
      ["Contact", (org.contactName ?? "") + " (" + (org.contactEmail ?? "no email") + ")"],
      ["Phone", org.contactPhone || "Not given"],
      ["Location", where],
      ["Website", org.website || "Not given"],
    ];
    const app = (org.applicationJson ?? {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(app)) if (v) rows.push([k, String(v)]);
    const admin = renderEmail({
      title: "New " + kind + " application",
      intro: org.name + " applied to join " + brand.name + " as a " + kind + ". Review the details and approve or reject it in the admin.",
      blocks: [{ rows }],
      cta: { label: "Review application", url: siteUrl(supplier ? "/admin/suppliers" : "/admin/retailers") },
      footer: "Admin alert from " + brand.name + ". Change who receives these in Admin, Settings.",
    });
    await sendMail({ to: await admins(), subject: "New " + kind + " application: " + org.name, html: admin.html, text: admin.text, tag: "admin-application", replyTo: org.contactEmail ?? undefined });
  });
}

export function notifyOrgDecision(orgId: string, status: "APPROVED" | "REJECTED" | "SUSPENDED", notes?: string) {
  return safe("org.decision", async () => {
    const org = await db.organization.findUnique({ where: { id: orgId } });
    if (!org) return;
    const supplier = org.type === "SUPPLIER";
    const hi = "Hi " + (org.contactName || "there") + ", ";
    let mail: { html: string; text: string };
    let subject: string;
    if (status === "APPROVED") {
      subject = supplier ? "Your supplier account is approved" : "Your trade account is approved";
      mail = renderEmail({
        title: supplier ? "Welcome aboard: your supplier account is approved" : "Welcome aboard: your trade account is approved",
        intro: hi + (supplier ? org.name + " can now list sapphires and rubies on " + brand.name + "." : org.name + " now has trade access to reviewed Sri Lankan sapphires and rubies on " + brand.name + "."),
        blocks: supplier
          ? [
              { rows: [["Step 1", "Connect your inventory sheet in Supplier, Feed"], ["Step 2", "Add five photos and one video per stone"], ["Step 3", "Fix anything the validation report flags"], ["Step 4", "Confirm reservation requests when retailers reserve"]] },
              { p: "Your supplier price stays confidential. Retailers only ever see their own account price." },
            ]
          : [
              { rows: [["Trade prices", "Shown on every listing for your account"], ["Reservations", "Reserve a stone in one click; the supplier confirms"], ["API", "Create scoped keys under Developers"]] },
              { p: "Reservations lock a stone at once and become orders after the supplier confirms possession." },
            ],
        cta: { label: supplier ? "Open supplier dashboard" : "Open trade portal", url: siteUrl(supplier ? "/supplier/feed" : "/retailer") },
      });
    } else if (status === "REJECTED") {
      subject = "About your " + (supplier ? "supplier" : "trade") + " application";
      mail = renderEmail({
        title: "About your application",
        intro: hi + "thank you for your interest in " + brand.name + ". We are not able to approve the application for " + org.name + " at this time.",
        blocks: [...(notes ? [{ note: notes }] : []), { p: "If something has changed or you think we missed a detail, reply to this email and a person will take another look." }],
      });
    } else {
      subject = "Your " + brand.name + " account has been suspended";
      mail = renderEmail({
        title: "Your account has been suspended",
        intro: hi + "access for " + org.name + " to " + brand.name + " has been suspended.",
        blocks: [...(notes ? [{ note: notes }] : []), { p: "Reply to this email if you have questions or want to resolve this." }],
      });
    }
    await sendMail({ to: await orgRecipients(org.id), subject, html: mail.html, text: mail.text, tag: "org-" + status.toLowerCase() });
  });
}

/* ---------- Reservations ---------- */

async function loadHold(holdId: string) {
  return db.availabilityHold.findUnique({ where: { id: holdId }, include: { gemstone: true, retailer: true } });
}

export function notifyHoldCreated(holdId: string) {
  return safe("hold.created", async () => {
    const h = await loadHold(holdId);
    if (!h) return;
    const g = h.gemstone;
    const desc = gemDesc(g);
    if (h.sandbox) {
      const ret = renderEmail({ title: "Sandbox reservation received", intro: "Your sandbox reservation is held. DEMO reservations are confirmed automatically so you can test placing an order.", blocks: [{ rows: [["Reference", h.publicId], ["Stone", desc], ["Your price", usd(h.sellPriceUsd)]] }, SB_NOTE], cta: { label: "View reservations", url: siteUrl("/retailer/reservations") } });
      await sendMail({ to: await orgRecipients(h.retailerOrgId), subject: SB(true, "Reservation " + h.publicId + " received"), html: ret.html, text: ret.text, tag: "sandbox-hold" });
      return;
    }
    const sup = renderEmail({
      title: "Please confirm a reservation",
      intro: "A verified retailer has reserved one of your stones. Please confirm you still hold it, or reject the request if it has sold elsewhere.",
      blocks: [
        { rows: [["Reference", h.publicId], ["Your SKU", g.supplierSku], ["Stone", desc], ["Confirm by", utc(h.expiresAt)]] },
        { note: "If the request is not answered in time it expires automatically and the stone returns to the catalog." },
      ],
      cta: { label: "Confirm or reject", url: siteUrl("/supplier/holds") },
    });
    await sendMail({ to: await orgRecipients(g.supplierOrgId), subject: "Reservation request: please confirm " + g.supplierSku, html: sup.html, text: sup.text, tag: "hold-created-supplier" });

    const ret = renderEmail({
      title: "Reservation received",
      intro: "Your reservation is held on the platform. The supplier now confirms they have the stone in hand; we email you as soon as they do.",
      blocks: [{ rows: [["Reference", h.publicId], ["Stone", desc], ["Your price", usd(h.sellPriceUsd)], ["Supplier confirmation due", utc(h.expiresAt)]] }],
      cta: { label: "View reservations", url: siteUrl("/retailer/reservations") },
    });
    await sendMail({ to: await orgRecipients(h.retailerOrgId), subject: "Reservation " + h.publicId + " received", html: ret.html, text: ret.text, tag: "hold-created-retailer" });

    const adm = renderEmail({
      title: "New reservation",
      intro: h.retailer.name + " reserved " + g.supplierSku + ". Waiting for supplier confirmation.",
      blocks: [{ rows: [["Reference", h.publicId], ["Stone", desc], ["Sell price", usd(h.sellPriceUsd)], ["Expires", utc(h.expiresAt)]] }],
      cta: { label: "Open reservations", url: siteUrl("/admin/holds") },
      footer: "Admin alert from " + brand.name + ".",
    });
    await sendMail({ to: await admins(), subject: "New reservation " + h.publicId + " (" + g.supplierSku + ")", html: adm.html, text: adm.text, tag: "admin-hold" });
  });
}

export function notifyHoldConfirmed(holdId: string) {
  return safe("hold.confirmed", async () => {
    const h = await loadHold(holdId);
    if (!h) return;
    const desc = gemDesc(h.gemstone);
    if (h.sandbox) {
      const ret = renderEmail({ title: "Sandbox reservation confirmed", intro: "The DEMO supplier confirmed automatically. You can now test placing the order.", blocks: [{ rows: [["Reference", h.publicId], ["Stone", desc], ["Your price", usd(h.sellPriceUsd)]] }, SB_NOTE], cta: { label: "Place the order", url: siteUrl("/retailer/reservations") } });
      await sendMail({ to: await orgRecipients(h.retailerOrgId), subject: SB(true, "Confirmed: reservation " + h.publicId), html: ret.html, text: ret.text, tag: "sandbox-hold" });
      return;
    }
    const ret = renderEmail({
      title: "Supplier confirmed your reservation",
      intro: "Good news: the supplier has confirmed they hold the stone. You can now place the order.",
      blocks: [{ rows: [["Reference", h.publicId], ["Stone", desc], ["Your price", usd(h.sellPriceUsd)]] }],
      cta: { label: "Place the order", url: siteUrl("/retailer/reservations") },
    });
    await sendMail({ to: await orgRecipients(h.retailerOrgId), subject: "Confirmed: reservation " + h.publicId, html: ret.html, text: ret.text, tag: "hold-confirmed" });
    const adm = renderEmail({ title: "Reservation confirmed", intro: "The supplier confirmed " + h.publicId + " (" + h.gemstone.supplierSku + ") for " + h.retailer.name + ".", cta: { label: "Open reservations", url: siteUrl("/admin/holds") }, footer: "Admin alert from " + brand.name + "." });
    await sendMail({ to: await admins(), subject: "Reservation confirmed " + h.publicId, html: adm.html, text: adm.text, tag: "admin-hold" });
    const sup = renderEmail({ title: "Reservation confirmed: keep this stone aside", intro: "Thank you for confirming. Please keep the stone aside and do not sell it elsewhere; the retailer can now place the order and we will email you when they do.", blocks: [{ rows: [["Reference", h.publicId], ["Your SKU", h.gemstone.supplierSku], ["Stone", desc]] }], cta: { label: "Open reservations", url: siteUrl("/supplier/holds") } });
    await sendMail({ to: await orgRecipients(h.gemstone.supplierOrgId), subject: "Confirmed: keep " + h.gemstone.supplierSku + " aside", html: sup.html, text: sup.text, tag: "hold-confirmed-supplier" });
  });
}

export function notifyHoldReleased(holdId: string, to: "EXPIRED" | "REJECTED" | "CANCELLED") {
  return safe("hold.released", async () => {
    const h = await loadHold(holdId);
    if (!h) return;
    const g = h.gemstone;
    const desc = gemDesc(g);
    const why = to === "REJECTED" ? "The supplier could not confirm this stone, so it is no longer held for you." : to === "EXPIRED" ? "The supplier did not confirm in time, so the reservation expired and the stone is no longer held for you." : "This reservation was cancelled and the stone is no longer held for you.";
    const ret = renderEmail({
      title: to === "REJECTED" ? "Reservation not confirmed" : to === "EXPIRED" ? "Reservation expired" : "Reservation cancelled",
      intro: why,
      blocks: [{ rows: [["Reference", h.publicId], ["Stone", desc]] }, { p: "Similar stones may be available in the catalog." }],
      cta: { label: "Browse the catalog", url: siteUrl(g.gemstoneType === "ruby" ? "/rubies" : "/sapphires") },
    });
    await sendMail({ to: await orgRecipients(h.retailerOrgId), subject: SB(h.sandbox, "Reservation " + h.publicId + " " + to.toLowerCase()), html: ret.html, text: ret.text, tag: h.sandbox ? "sandbox-hold" : "hold-" + to.toLowerCase() });
    if (h.sandbox) return;
    const supText =
      to === "EXPIRED"
        ? { title: "A reservation request expired", intro: "A reservation request for " + g.supplierSku + " expired without confirmation, so the stone is back in the catalog. Please keep your sheet current so stones you no longer hold are not reserved." }
        : to === "CANCELLED"
          ? { title: "A reservation was cancelled", intro: "The reservation for " + g.supplierSku + " was cancelled. You no longer need to keep this stone aside; it is back in the catalog." }
          : { title: "Reservation rejected", intro: "You rejected the reservation for " + g.supplierSku + ". The stone stays off the catalog until your sheet shows it as available again." };
    const sup = renderEmail({ ...supText, blocks: [{ rows: [["Reference", h.publicId], ["Your SKU", g.supplierSku]] }], cta: { label: "Open reservations", url: siteUrl("/supplier/holds") } });
    await sendMail({ to: await orgRecipients(g.supplierOrgId), subject: "Reservation " + to.toLowerCase() + ": " + g.supplierSku, html: sup.html, text: sup.text, tag: "hold-" + to.toLowerCase() + "-supplier" });
    const adm = renderEmail({ title: "Reservation " + to.toLowerCase(), intro: h.publicId + " (" + g.supplierSku + ") for " + h.retailer.name + " was " + to.toLowerCase() + ".", cta: { label: "Open reservations", url: siteUrl("/admin/holds") }, footer: "Admin alert from " + brand.name + "." });
    await sendMail({ to: await admins(), subject: "Reservation " + to.toLowerCase() + " " + h.publicId, html: adm.html, text: adm.text, tag: "admin-hold" });
  });
}

/* ---------- Orders ---------- */

async function loadOrder(orderId: string) {
  return db.order.findUnique({ where: { id: orderId }, include: { retailer: true, items: { include: { gemstone: true } } } });
}

export function notifyOrderPlaced(orderId: string) {
  return safe("order.placed", async () => {
    const o = await loadOrder(orderId);
    if (!o) return;
    const stones = o.items.map((i) => gemDesc(i.gemstone)).join("; ");
    if (o.sandbox) {
      const ret = renderEmail({ title: "Sandbox order placed", intro: "Your sandbox order went through. Nothing will ship and no supplier was contacted.", blocks: [{ rows: [["Order", o.publicId], ["Stones", stones], ["Subtotal", usd(o.subtotalUsd)]] }], cta: { label: "View orders", url: siteUrl("/retailer/orders") } });
      await sendMail({ to: await orgRecipients(o.retailerOrgId), subject: SB(true, "Order " + o.publicId + " placed"), html: ret.html, text: ret.text, tag: "sandbox-order" });
      return;
    }
    const ret = renderEmail({
      title: "Order placed",
      intro: "Thank you. Your order is in and our operations team will confirm shipping and inspection details.",
      blocks: [{ rows: [["Order", o.publicId], ["Stones", stones], ["Subtotal", usd(o.subtotalUsd)]] }],
      cta: { label: "View orders", url: siteUrl("/retailer/orders") },
    });
    await sendMail({ to: await orgRecipients(o.retailerOrgId), subject: "Order " + o.publicId + " placed", html: ret.html, text: ret.text, tag: "order-placed" });
    const bySupplier = new Map<string, string[]>();
    for (const it of o.items) bySupplier.set(it.gemstone.supplierOrgId, [...(bySupplier.get(it.gemstone.supplierOrgId) ?? []), it.gemstone.supplierSku]);
    for (const [supplierOrgId, skus] of Array.from(bySupplier.entries())) {
      const sup = renderEmail({ title: "A confirmed reservation became an order", intro: "Please prepare the following stone(s) for dispatch. Our operations team will contact you with shipping and inspection instructions.", blocks: [{ rows: [["Order", o.publicId], ["Your SKU(s)", skus.join(", ")]] }], cta: { label: "Open supplier dashboard", url: siteUrl("/supplier") } });
      await sendMail({ to: await orgRecipients(supplierOrgId), subject: "Order placed for " + skus.join(", "), html: sup.html, text: sup.text, tag: "order-placed-supplier" });
    }
    const adm = renderEmail({ title: "New order", intro: o.retailer.name + " placed order " + o.publicId + ".", blocks: [{ rows: [["Stones", stones], ["Subtotal", usd(o.subtotalUsd)]] }], cta: { label: "Open orders", url: siteUrl("/admin/orders") }, footer: "Admin alert from " + brand.name + "." });
    await sendMail({ to: await admins(), subject: "New order " + o.publicId + " from " + o.retailer.name, html: adm.html, text: adm.text, tag: "admin-order" });
  });
}

export function notifyOrderStatus(orderId: string, status: string, tracking?: { carrier?: string; number?: string; url?: string }) {
  return safe("order.status", async () => {
    const o = await loadOrder(orderId);
    if (!o || o.sandbox) return;
    const label: Record<string, string> = { CONFIRMED: "confirmed", FULFILLING: "being prepared", SHIPPED: "shipped", DELIVERED: "delivered", CANCELLED: "cancelled" };
    const word = label[status] ?? status.toLowerCase();
    const rows: Rows = [["Order", o.publicId], ["Status", word]];
    if (tracking?.carrier) rows.push(["Carrier", tracking.carrier]);
    if (tracking?.number) rows.push(["Tracking number", tracking.number]);
    const mail = renderEmail({
      title: "Your order is " + word,
      intro: status === "SHIPPED" ? "Your stones are on the way." : status === "DELIVERED" ? "Your order has been delivered. Thank you for buying through " + brand.name + "." : status === "CANCELLED" ? "This order has been cancelled. Reply to this email if you have questions." : "Here is the latest on your order.",
      blocks: [{ rows }],
      cta: tracking?.url ? { label: "Track shipment", url: tracking.url } : { label: "View orders", url: siteUrl("/retailer/orders") },
    });
    await sendMail({ to: await orgRecipients(o.retailerOrgId), subject: "Order " + o.publicId + " " + word, html: mail.html, text: mail.text, tag: "order-" + status.toLowerCase() });
  });
}
