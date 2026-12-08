"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, audit } from "@/lib/auth";
import { slugify } from "@/lib/ids";
import { notifyApplicationReceived } from "@/lib/notify";

const base = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(120),
  password: z.string().min(10, "Use at least 10 characters").max(200),
  company: z.string().trim().min(2, "Enter the business name").max(120),
  country: z.string().trim().min(2, "Enter the country").max(80),
  city: z.string().trim().max(80).optional(),
  website: z.string().trim().max(200).optional().transform((v) => (v && !/^https?:\/\//.test(v) ? `https://${v}` : v)),
  phone: z.string().trim().max(40).optional(),
});
const supplierSchema = base.extend({
  specialties: z.string().trim().min(2, "Tell us what you supply").max(200),
  years: z.string().regex(/^\d{0,3}$/).optional(),
  channels: z.string().trim().max(1000).optional(),
  inventorySize: z.string().trim().max(60).optional(),
});
const retailerSchema = base.extend({
  businessType: z.string().trim().min(2, "Select or describe your business type").max(80),
  platform: z.string().trim().max(80).optional(),
  taxId: z.string().trim().max(60).optional(),
  monthlyVolume: z.string().trim().max(60).optional(),
  useCase: z.string().trim().max(1000).optional(),
});

export type ApplyState = { ok: boolean; errors?: Record<string, string>; message?: string };

async function uniqueSlug(name: string) {
  let s = slugify(name) || "org";
  let i = 1;
  while (await db.organization.findUnique({ where: { slug: s } })) s = `${slugify(name)}-${++i}`;
  return s;
}

export async function applySupplier(_: ApplyState, fd: FormData): Promise<ApplyState> {
  const parsed = supplierSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email.toLowerCase() } })) return { ok: false, errors: { email: "An account with this email already exists. Sign in instead." } };
  const org = await db.organization.create({
    data: {
      type: "SUPPLIER", status: "APPLICANT", name: d.company, slug: await uniqueSlug(d.company), country: d.country, city: d.city, website: d.website || null, contactName: d.name, contactEmail: d.email.toLowerCase(), contactPhone: d.phone,
      applicationJson: { specialties: d.specialties, years: d.years, channels: d.channels, inventorySize: d.inventorySize },
      supplierProfile: { create: { specialties: d.specialties, yearsInBusiness: d.years ? Number(d.years) : null } },
    },
  });
  const user = await db.user.create({ data: { email: d.email.toLowerCase(), name: d.name, role: "SUPPLIER", passwordHash: await hashPassword(d.password), memberships: { create: { orgId: org.id, role: "OWNER" } } } });
  await audit("application.supplier", { actorId: user.id, targetType: "Organization", targetId: org.id });
  void notifyApplicationReceived(org.id);
  return { ok: true, message: "Application received. We review supplier applications manually and email you when there is a decision. You can sign in now to prepare your inventory sheet; publishing is enabled after approval." };
}

export async function applyRetailer(_: ApplyState, fd: FormData): Promise<ApplyState> {
  const parsed = retailerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email.toLowerCase() } })) return { ok: false, errors: { email: "An account with this email already exists. Sign in instead." } };
  const org = await db.organization.create({
    data: {
      type: "RETAILER", status: "APPLICANT", name: d.company, slug: await uniqueSlug(d.company), country: d.country, city: d.city, website: d.website || null, contactName: d.name, contactEmail: d.email.toLowerCase(), contactPhone: d.phone,
      applicationJson: { businessType: d.businessType, platform: d.platform, monthlyVolume: d.monthlyVolume, useCase: d.useCase },
      retailerProfile: { create: { businessType: d.businessType, platform: d.platform, taxId: d.taxId, monthlyVolume: d.monthlyVolume } },
    },
  });
  const user = await db.user.create({ data: { email: d.email.toLowerCase(), name: d.name, role: "RETAILER", passwordHash: await hashPassword(d.password), memberships: { create: { orgId: org.id, role: "OWNER" } } } });
  await audit("application.retailer", { actorId: user.id, targetType: "Organization", targetId: org.id });
  void notifyApplicationReceived(org.id);
  return { ok: true, message: "Application received. We verify trade buyers manually and email you when there is a decision. You can sign in now to read the API docs and create a sandbox key after approval." };
}
