// Catálogo de DEMONSTRAÇÃO, só para ambiente de teste. Todos os produtos levam "[DEMO]" no nome.
import type { PrismaClient } from "@prisma/client";
import { buildSearchText } from "../src/lib/catalog";

export async function seedDemo(db: PrismaClient) {
  const cat = async (slug: string) => (await db.category.findUniqueOrThrow({ where: { slug } })).id;
  const items = [
    { name: "[DEMO] Case MagSafe transparente", brand: "Baiana", dept: "ACESSORIOS", cat: "cases-iphone", compat: ["iPhone 15", "iPhone 15 Pro", "iPhone 16"], variants: [
      { sku: "DEMO-CASE-15-TR", model: "iPhone 15", color: "Transparente", price: "18.90", stock: 120 },
      { sku: "DEMO-CASE-15P-TR", model: "iPhone 15 Pro", color: "Transparente", price: "18.90", stock: 80 },
      { sku: "DEMO-CASE-16-PT", model: "iPhone 16", color: "Preto", price: "19.90", stock: 60 },
    ] },
    { name: "[DEMO] Case silicone premium", brand: "Baiana", dept: "ACESSORIOS", cat: "cases-samsung", compat: ["Galaxy A15"], variants: [
      { sku: "DEMO-CASE-A15-RS", model: "Galaxy A15", color: "Rosa", price: "9.90", stock: 200 },
      { sku: "DEMO-CASE-A15-PT", model: "Galaxy A15", color: "Preto", price: "9.90", stock: 150 },
    ] },
    { name: "[DEMO] Fonte USB-C 20W", brand: "Baiana", dept: "ACESSORIOS", cat: "fontes-e-carregadores", compat: ["iPhone", "iPad"], variants: [
      { sku: "DEMO-FONTE-20W", model: null, color: "Branco", price: "24.90", stock: 90 },
    ] },
    { name: "[DEMO] Película cerâmica 9D", brand: "Baiana", dept: "ACESSORIOS", cat: "pelicula-ceramica", compat: ["iPhone 13", "iPhone 14"], variants: [
      { sku: "DEMO-PEL-CER-13", model: "iPhone 13", color: "Preto", price: "3.50", stock: 500 },
    ] },
    { name: "[DEMO] Tela iPhone 13 incell", brand: "Baiana", dept: "PECAS", cat: "telas-e-displays", compat: ["iPhone 13"], variants: [
      { sku: "DEMO-TELA-13-INC", model: "iPhone 13", color: null, price: "189.00", stock: 12 },
    ] },
  ] as const;
  for (const it of items) {
    const exists = await db.product.findFirst({ where: { name: it.name } });
    if (exists) continue;
    const variants = it.variants.map((v) => ({ sku: v.sku, model: v.model, color: v.color, wholesalePrice: v.price, stock: v.stock }));
    await db.product.create({
      data: {
        name: it.name,
        slug: it.variants[0].sku.toLowerCase(),
        brand: it.brand,
        department: it.dept,
        categoryId: await cat(it.cat),
        compatibility: [...it.compat],
        status: "ACTIVE",
        featured: true,
        searchText: buildSearchText({ name: it.name, brand: it.brand, compatibility: [...it.compat] }, variants),
        variants: { create: variants },
      },
    });
  }
  console.log("Catálogo de demonstração criado.");
}
