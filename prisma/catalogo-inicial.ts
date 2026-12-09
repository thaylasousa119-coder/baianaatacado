/**
 * Produtos enviados pela Thay para cadastrar (tabela "Transparente Indução", 09/12/2026).
 * Só CRIA o que ainda não existe (pelo slug do produto e pelo SKU de cada modelo).
 * Nunca sobrescreve: preço, estoque e fotos editados depois no painel ficam como estão.
 */
import type { PrismaClient } from "@prisma/client";
import { normalize } from "../src/lib/text";

const MODELOS: [string, string][] = [
  ["iPhone XR", "TA-XR"],
  ["iPhone 11", "TA-11"], ["iPhone 11 Pro", "TA-11PRO"], ["iPhone 11 Pro Max", "TA-11PM"],
  ["iPhone 12 mini", "TA-12MINI"], ["iPhone 12", "TA-12"], ["iPhone 12 Pro", "TA-12PRO"], ["iPhone 12 Pro Max", "TA-12PM"],
  ["iPhone 13 mini", "TA-13MINI"], ["iPhone 13", "TA-13"], ["iPhone 13 Pro", "TA-13PRO"], ["iPhone 13 Pro Max", "TA-13PM"],
  ["iPhone 14", "TA-14"], ["iPhone 14 Plus", "TA-14PLUS"], ["iPhone 14 Pro", "TA-14PRO"], ["iPhone 14 Pro Max", "TA-14PM"],
  ["iPhone 15", "TA-15"], ["iPhone 15 Plus", "TA-15PLUS"], ["iPhone 15 Pro", "TA-15PRO"], ["iPhone 15 Pro Max", "TA-15PM"],
  ["iPhone 16", "TA-16"], ["iPhone 16 Pro", "TA-16PRO"], ["iPhone 16 Pro Max", "TA-16PM"], ["iPhone 16e", "TA-16E"],
  ["iPhone 17", "TA-17"], ["iPhone Air", "TA-AIR"], ["iPhone 17 Pro", "TA-17PRO"], ["iPhone 17 Pro Max", "TA-17PM"],
  ["iPhone 17e", "TA-17E"], ["iPhone 18 Pro", "TA-18PRO"], ["iPhone 18 Pro Max", "TA-18PM"],
];

export async function catalogoInicial(db: PrismaClient) {
  const slug = "capa-transparente-inducao";
  if (await db.product.findUnique({ where: { slug } })) return;
  const already = await db.variant.count({ where: { sku: { in: MODELOS.map((m) => m[1]) } } });
  if (already) return; // algum SKU já foi cadastrado à mão: não duplica.

  const cat = (await db.category.findUnique({ where: { slug: "cases-iphone" } })) ?? (await db.category.findUnique({ where: { slug: "capas-e-cases-premium" } }));
  const name = "Capa Transparente Indução";
  const compat = MODELOS.map((m) => m[0]);
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description:
          "Capa transparente com anel magnético, compatível com carregamento por indução. Foto ilustrativa: a mesma imagem vale para todos os modelos. Escolha o modelo do aparelho na lista.",
        compatibility: compat,
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "capa transparente magnetica magsafe inducao", cat?.name, ...compat, ...MODELOS.map((m) => m[1])].filter(Boolean).join(" ")),
        images: {
          create: [
            { url: "/produtos/capa-transparente-inducao-1.webp", alt: "Capa transparente com anel magnético (foto ilustrativa)", sortOrder: 0, isMain: true },
            { url: "/produtos/capa-transparente-inducao-2.webp", alt: "Capa transparente vista de frente (foto ilustrativa)", sortOrder: 1 },
          ],
        },
      },
    });
    for (const [model, sku] of MODELOS) {
      const v = await tx.variant.create({
        data: { productId: p.id, sku, model, costPrice: "5.00", wholesalePrice: "12.00", stock: 10, minQty: 1 },
      });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 10, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, MODELOS.length, "modelos");
}
