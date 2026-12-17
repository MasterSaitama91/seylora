"use server";
import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSuperAdmin, hashPassword, audit } from "@/lib/auth";
import { slugify } from "@/lib/ids";
import { sendAccountInvite } from "@/lib/invite";

const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);
const base = z.object({
  kind: z.enum(["SUPPLIER", "RETAILER", "OPS"]),
  name: z.string().trim().min(2, "Enter the contact's name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  phone: opt(40),
});
const orgFields = z.object({
  company: z.string().trim().min(2, "Enter the business name").max(120),
  country: z.string().trim().min(2, "Enter the country").max(80),
  city: opt(80),
  website: opt(200).transform((v) => (v && !/^https?:\/\//.test(v) ? `https://${v}` : v)),
  notes: opt(500),
});
const supplierSchema = base.merge(orgFields).extend({ specialties: z.string().trim().min(2, "Enter what they supply").max(200), years: z.string().regex(/^\d{0,3}$/, "Years must be a number").optional() });
const retailerSchema = base.merge(orgFields).extend({ businessType: z.string().trim().min(2, "Enter the business type").max(80), platform: opt(80) });

export type CreateAccountState = { ok?: boolean; message?: string; errors?: Record<string, string> };

async function uniqueSlug(name: string) {
  const root = slugify(name) || "org";
  let s = root;
  let i = 1;
  while (await db.organization.findUnique({ where: { slug: s } })) s = `${root}-${++i}`;
  return s;
}

async function platformOrgId() {
  const p = await db.organization.findFirst({ where: { type: "PLATFORM" } });
  if (p) return p.id;
  const created = await db.organization.create({ data: { type: "PLATFORM", status: "APPROVED", name: "Platform", slug: await uniqueSlug("platform"), approvedAt: new Date() } });
  return created.id;
}

export async function createAccount(_: CreateAccountState, fd: FormData): Promise<CreateAccountState> {
  const admin = await requireSuperAdmin();
  const raw = Object.fromEntries(fd);
  const kind = String(raw.kind ?? "");
  const schema = kind === "SUPPLIER" ? supplierSchema : kind === "RETAILER" ? retailerSchema : base;
  const p = schema.safeParse(raw);
  if (!p.success) return { ok: false, errors: Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const d = p.data as z.infer<typeof base> & Partial<z.infer<typeof supplierSchema>> & Partial<z.infer<typeof retailerSchema>>;
  if (await db.user.findUnique({ where: { email: d.email } })) return { ok: false, errors: { email: "An account with this email already exists." } };

  // Nobody knows this password: the user chooses their own through the invite link.
  const passwordHash = await hashPassword(randomBytes(32).toString("base64url"));
  const now = new Date();
  let orgId: string;
  if (d.kind === "OPS") {
    orgId = await platformOrgId();
  } else {
    const supplier = d.kind === "SUPPLIER";
    const org = await db.organization.create({
      data: {
        type: d.kind, status: "APPROVED", approvedAt: now, name: d.company!, slug: await uniqueSlug(d.company!), country: d.country, city: d.city, website: d.website ?? null,
        contactName: d.name, contactEmail: d.email, contactPhone: d.phone, reviewNotes: d.notes ?? "Account created by SuperAdmin",
        applicationJson: supplier ? { specialties: d.specialties, years: d.years, createdBy: "SuperAdmin" } : { businessType: d.businessType, platform: d.platform, createdBy: "SuperAdmin" },
        ...(supplier
          ? { supplierProfile: { create: { specialties: d.specialties, yearsInBusiness: d.years ? Number(d.years) : null } } }
          : { retailerProfile: { create: { businessType: d.businessType, platform: d.platform, verifiedAt: now } } }),
      },
    });
    orgId = org.id;
  }
  const user = await db.user.create({ data: { email: d.email, name: d.name, role: d.kind, passwordHash, memberships: { create: { orgId, role: d.kind === "OPS" ? "MEMBER" : "OWNER" } } } });
  await audit("account.create", { actorId: admin.id, targetType: "User", targetId: user.id, meta: { kind: d.kind, email: d.email, orgId } });
  const invite = await sendAccountInvite(user.id);
  if (invite.sent) await audit("account.invite_sent", { actorId: admin.id, targetType: "User", targetId: user.id });
  revalidatePath("/admin/accounts");
  revalidatePath("/admin/suppliers");
  revalidatePath("/admin/retailers");
  const label = d.kind === "OPS" ? "Operations account" : d.kind === "SUPPLIER" ? "Supplier account" : "Retailer account";
  return { ok: true, message: label + " created and approved for " + d.email + ". " + (invite.sent ? "Invite email sent; the link works for 72 hours." : invite.reason) };
}

export async function resendInvite(userId: string): Promise<{ ok: boolean; message: string }> {
  const admin = await requireSuperAdmin();
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return { ok: false, message: "User not found." };
  if (user.role === "SUPERADMIN") return { ok: false, message: "SuperAdmin accounts use Forgot password." };
  const r = await sendAccountInvite(userId);
  if (r.sent) await audit("account.invite_sent", { actorId: admin.id, targetType: "User", targetId: userId });
  revalidatePath("/admin/accounts");
  return r.sent ? { ok: true, message: "New invite sent to " + user.email + ". Older links no longer work." } : { ok: false, message: r.reason ?? "Email failed." };
}
