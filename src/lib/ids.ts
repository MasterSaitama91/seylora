import { customAlphabet } from "nanoid";

const alphabet = "23456789abcdefghjkmnpqrstuvwxyz";
const gen = customAlphabet(alphabet, 12);

export const newPublicId = (prefix: "gem" | "hold" | "ord" | "key") => `${prefix}_${gen()}`;

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function gemSlug(parts: { type: string; carat?: string | number | null; origin?: string | null; shape?: string | null; color?: string | null; publicId: string }) {
  const bits = [parts.carat ? `${parts.carat}ct` : null, parts.color, parts.origin, parts.shape, parts.type]
    .filter(Boolean)
    .join(" ");
  return `${slugify(bits)}-${parts.publicId.replace("gem_", "")}`;
}
