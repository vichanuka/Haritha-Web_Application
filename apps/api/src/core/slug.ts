import type { Model } from "mongoose";

/** "Fruit Plants(Local)" -> "fruit-plants-local" */
export const slugify = (text: string): string =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "item";

/**
 * A slug not yet used in the collection: "mango", then "mango-2", "mango-3"...
 * `taken` lets a batch (e.g. a migration) reserve slugs it has not saved yet.
 */
export const uniqueSlug = async (
  model: Model<{ slug?: string }>,
  text: string,
  taken: Set<string> = new Set(),
): Promise<string> => {
  const base = slugify(text);
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    if (!taken.has(candidate) && !(await model.exists({ slug: candidate }))) return candidate;
  }
};
