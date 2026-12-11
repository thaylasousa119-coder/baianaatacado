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

/** Cabos Kaidi (planilha da Thay, 10/12/2026): 1 produto com 4 tipos, para o lojista pedir tudo numa página. */
const CABOS: [string, string, string][] = [
  ["USB-A para USB-C", "KAI-UA-UC", "6.00"],
  ["USB-A para Lightning", "KAI-UA-LT", "6.00"],
  ["USB-C para USB-C", "KAI-UC-UC", "7.50"],
  ["USB-C para Lightning", "KAI-UC-LT", "7.50"],
];

export async function cabosKaidi(db: PrismaClient) {
  const slug = "cabo-kaidi";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku: { in: CABOS.map((c) => c[1]) } } })) return;
  const cat = await db.category.findUnique({ where: { slug: "cabos" } });
  const name = "Cabo Kaidi";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "Kaidi",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Cabo de recarga Kaidi, branco. Escolha o tipo na lista: USB-A ou USB-C na ponta da fonte; USB-C ou Lightning na ponta do aparelho.",
        warranty: "30 dias",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "kaidi cabo carregador usb tipo c type-c lightning iphone", cat?.name, ...CABOS.flatMap((c) => [c[0], c[1]])].filter(Boolean).join(" ")),
        images: {
          create: [
            { url: "/produtos/cabo-kaidi-c-lightning.webp", alt: "Cabo Kaidi USB-C para Lightning", sortOrder: 0, isMain: true },
            { url: "/produtos/cabo-kaidi-usb-lightning.webp", alt: "Cabo Kaidi USB-A para Lightning", sortOrder: 1 },
            { url: "/produtos/cabo-kaidi-c-c.webp", alt: "Cabo Kaidi USB-C para USB-C", sortOrder: 2 },
          ],
        },
      },
    });
    for (const [model, sku, cost] of CABOS) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: cost, wholesalePrice: "12.00", stock: 20, minQty: 4 } });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 20, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, CABOS.length, "tipos");
}

/** Películas 3D (lista da Thay, 11/12/2026): 1 produto com 11 modelos, R$ 5,00 cada, 10 un., mínimo 4. */
const PELICULAS: [string, string, string][] = [
  ["iPhone 12 / 12 Pro", "P3D-IP12", "0.60"],
  ["iPhone 12 Pro Max", "P3D-IP12PM", "0.60"],
  ["iPhone 15 / 15 Pro", "P3D-IP15", "0.60"],
  ["iPhone 17", "P3D-IP17", "0.60"],
  ["iPhone 17 Pro Max / 18 Pro Max", "P3D-IP17PM", "0.60"],
  ["Redmi Note 12", "P3D-RN12", "1.30"],
  ["Redmi 13C", "P3D-R13C", "1.30"],
  ["Samsung A16 / A17", "P3D-SA16", "0.60"],
  ["Samsung A20 / A30", "P3D-SA20", "0.60"],
  ["Samsung A27", "P3D-SA27", "1.30"],
  ["Samsung A37", "P3D-SA37", "0.60"],
];

export async function peliculas3d(db: PrismaClient) {
  const slug = "pelicula-3d";
  const ja = await db.product.findUnique({ where: { slug }, select: { id: true, _count: { select: { images: true } } } });
  if (ja) {
    // Já existe uma "Película 3D" criada no painel: só ACRESCENTA os modelos que faltam (pelo SKU),
    // sem mexer nos que já estão lá. Coloca a foto se o produto não tiver nenhuma.
    const usados = new Set((await db.variant.findMany({ where: { sku: { in: PELICULAS.map((c) => c[1]) } }, select: { sku: true } })).map((v) => v.sku));
    const faltam = PELICULAS.filter((c) => !usados.has(c[1]));
    if (!faltam.length && ja._count.images) return;
    await db.$transaction(async (tx) => {
      if (!ja._count.images) await tx.productImage.create({ data: { productId: ja.id, url: "/produtos/pelicula-3d.webp", alt: "Películas 3D empilhadas (foto ilustrativa)", sortOrder: 0, isMain: true } });
      for (const [model, sku, cost] of faltam) {
        const v = await tx.variant.create({ data: { productId: ja.id, sku, model, costPrice: cost, wholesalePrice: "5.00", stock: 10, minQty: 4 } });
        await tx.stockMovement.create({ data: { variantId: v.id, delta: 10, reason: "INITIAL" } });
      }
      const p = await tx.product.findUniqueOrThrow({ where: { id: ja.id }, include: { variants: true, category: true } });
      const compat = [...new Set([...p.compatibility, ...faltam.map((c) => c[0])])];
      await tx.product.update({
        where: { id: ja.id },
        data: {
          showcase: true,
          compatibility: compat,
          searchText: normalize([p.name, "pelicula vidro 3d tela iphone samsung galaxy xiaomi redmi", p.category?.name, ...compat, ...p.variants.flatMap((v) => [v.sku, v.model])].filter(Boolean).join(" ")),
        },
      });
    });
    console.log("Película 3D: acrescentados", faltam.length, "modelos ao produto existente");
    return;
  }
  if (await db.variant.count({ where: { sku: { in: PELICULAS.map((c) => c[1]) } } })) return;
  const cat = (await db.category.findUnique({ where: { slug: "pelicula-3d" } })) ?? (await db.category.findUnique({ where: { slug: "peliculas" } }));
  const name = "Película 3D";
  const compat = PELICULAS.map((c) => c[0]);
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Película de vidro 3D com borda preta, cobre a tela toda. Foto ilustrativa: a mesma imagem vale para todos os modelos. Escolha o modelo na lista.",
        compatibility: compat,
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "pelicula vidro 3d tela iphone samsung galaxy xiaomi redmi", cat?.name, ...compat, ...PELICULAS.map((c) => c[1])].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/pelicula-3d.webp", alt: "Películas 3D empilhadas (foto ilustrativa)", sortOrder: 0, isMain: true }] },
      },
    });
    for (const [model, sku, cost] of PELICULAS) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: cost, wholesalePrice: "5.00", stock: 10, minQty: 4 } });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 10, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, PELICULAS.length, "modelos");
}
