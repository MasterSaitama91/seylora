/**
 * Sandbox isolation for the retailer API.
 *
 * gsn_test_ (sandbox) keys only ever see and reserve stones from DEMO suppliers
 * (organization slug starting "demo-", created by the seed). gsn_live_ keys never
 * see DEMO stones. A sandbox reservation therefore can never hold a real stone or
 * alert a real supplier.
 */
import type { Prisma } from "@prisma/client";

export const DEMO_SUPPLIER_SLUG_PREFIX = "demo-";

export function isDemoSupplierSlug(slug: string | null | undefined) {
  return !!slug && slug.startsWith(DEMO_SUPPLIER_SLUG_PREFIX);
}

/** Gemstone where-fragment that scopes the catalog to the key's environment. */
export function envScope(sandbox: boolean): Prisma.GemstoneWhereInput {
  return sandbox
    ? { supplier: { slug: { startsWith: DEMO_SUPPLIER_SLUG_PREFIX } } }
    : { NOT: { supplier: { slug: { startsWith: DEMO_SUPPLIER_SLUG_PREFIX } } } };
}

/** AND a where clause with the environment scope. */
export function scoped(where: Prisma.GemstoneWhereInput, sandbox: boolean): Prisma.GemstoneWhereInput {
  return { AND: [where, envScope(sandbox)] };
}
