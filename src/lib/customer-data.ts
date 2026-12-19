import "server-only";
import { Prisma } from "@prisma/client";

/** Campos de variante que o lojista pode ver. costPrice fica de fora de propósito. */
export const customerVariantSelect = {
  id: true,
  sku: true,
  model: true,
  color: true,
  wholesalePrice: true,
  promoPrice: true,
  promoUntil: true,
  minQty: true,
  stock: true,
  active: true,
  priceTiers: { select: { minQty: true, price: true }, orderBy: { minQty: "asc" } },
} satisfies Prisma.VariantSelect;

export const customerProductSelect = {
  id: true,
  slug: true,
  name: true,
  brand: true,
  description: true,
  specs: true,
  warranty: true,
  compatibility: true,
  department: true,
  isNew: true,
  featured: true,
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }], select: { url: true, alt: true, color: true } },
  variants: { where: { active: true }, orderBy: [{ model: "asc" }, { color: "asc" }], select: customerVariantSelect },
} satisfies Prisma.ProductSelect;

export type CustomerProduct = Prisma.ProductGetPayload<{ select: typeof customerProductSelect }>;

const collator = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });
/** Ordena modelos de forma natural (iPhone 11, 11 Pro, 12... em vez de ordem alfabética pura). */
export function sortVariantsNatural<T extends { variants: { model: string | null; color: string | null }[] }>(p: T): T {
  p.variants.sort((a, b) => collator.compare(a.model ?? "", b.model ?? "") || collator.compare(a.color ?? "", b.color ?? ""));
  return p;
}
