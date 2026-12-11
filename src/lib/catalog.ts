import { Prisma, type Department } from "@prisma/client";
import { db } from "./db";
import { normalize } from "./text";

export function buildSearchText(p: { name: string; brand?: string | null; compatibility?: string[]; description?: string | null }, variants: { sku: string; barcode?: string | null; model?: string | null; color?: string | null }[], categoryName?: string | null) {
  return normalize(
    [p.name, p.brand, categoryName, ...(p.compatibility ?? []), ...variants.flatMap((v) => [v.sku, v.barcode, v.model, v.color])]
      .filter(Boolean)
      .join(" "),
  );
}

export async function refreshSearchText(productId: string) {
  const p = await db.product.findUniqueOrThrow({ where: { id: productId }, include: { variants: true, category: true } });
  await db.product.update({ where: { id: productId }, data: { searchText: buildSearchText(p, p.variants, p.category?.name) } });
}

export type CatalogQuery = {
  department?: Department | null;
  categoryId?: string | null;
  q?: string | null;
  brand?: string | null;
  color?: string | null;
  inStock?: boolean;
  promo?: boolean;
  page?: number;
  pageSize?: number;
};

/**
 * Busca de catálogo: cada palavra precisa aparecer no texto do produto (ex.: "a15 rosa"),
 * ou o texto precisa ser parecido o bastante (tolerância a erro de digitação via pg_trgm).
 * Retorna só IDs ordenados; quem chama carrega os dados conforme a permissão.
 */
export async function searchProductIds(q: CatalogQuery): Promise<{ ids: string[]; total: number }> {
  const pageSize = Math.min(q.pageSize ?? 24, 100);
  const page = Math.max(1, q.page ?? 1);
  const conds: Prisma.Sql[] = [Prisma.sql`p.status = 'ACTIVE'`];
  if (q.department) conds.push(Prisma.sql`p.department = ${q.department}::"Department"`);
  if (q.categoryId) conds.push(Prisma.sql`(p."categoryId" = ${q.categoryId} OR p."categoryId" IN (SELECT id FROM "Category" WHERE "parentId" = ${q.categoryId}))`);
  if (q.brand) conds.push(Prisma.sql`lower(p.brand) = lower(${q.brand})`);
  if (q.color) conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "Variant" v WHERE v."productId" = p.id AND v.active AND lower(v.color) = lower(${q.color}))`);
  if (q.inStock) conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "Variant" v WHERE v."productId" = p.id AND v.active AND v.stock > 0)`);
  if (q.promo) conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "Variant" v WHERE v."productId" = p.id AND v.active AND v."promoPrice" IS NOT NULL AND v."promoPrice" < v."wholesalePrice" AND (v."promoUntil" IS NULL OR v."promoUntil" > now()))`);

  const term = normalize(q.q ?? "");
  let order = Prisma.sql`p.featured DESC, p."updatedAt" DESC`;
  if (term) {
    const words = term.split(" ").filter(Boolean).slice(0, 8);
    const allWords = Prisma.join(words.map((w) => Prisma.sql`p."searchText" LIKE ${"%" + w + "%"}`), " AND ");
    conds.push(Prisma.sql`((${allWords}) OR word_similarity(${term}, p."searchText") > 0.45)`);
    order = Prisma.sql`word_similarity(${term}, p."searchText") DESC, p.featured DESC, p.name ASC`;
  }
  const where = Prisma.join(conds, " AND ");
  const [rows, count] = await Promise.all([
    db.$queryRaw<{ id: string }[]>`SELECT p.id FROM "Product" p WHERE ${where} ORDER BY ${order} LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
    db.$queryRaw<{ n: bigint }[]>`SELECT count(*)::bigint AS n FROM "Product" p WHERE ${where}`,
  ]);
  return { ids: rows.map((r) => r.id), total: Number(count[0]?.n ?? 0) };
}
