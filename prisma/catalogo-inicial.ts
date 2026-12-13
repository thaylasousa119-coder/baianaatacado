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

/** Películas 3D Samsung (estoque do sistema da loja, 12/12/2026). SKU = "P3D-" + ID do produto no sistema da loja. */
const SAMSUNG_3D: [string, string, string, number][] = [
  ["Galaxy A01 Core", "P3D-5628993", "1.50", 5],
  ["Galaxy A02", "P3D-5629009", "1.50", 21],
  ["Galaxy A02s", "P3D-5629021", "1.50", 16],
  ["Galaxy A04e", "P3D-5629061", "1.50", 17],
  ["Galaxy A8 2018", "P3D-5629371", "1.50", 17],
  ["Galaxy A10 / A10s", "P3D-5629095", "1.50", 28],
  ["Galaxy A10s", "P3D-5629099", "1.50", 31],
  ["Galaxy A11", "P3D-5629115", "1.50", 26],
  ["Galaxy A20 / A30 / A50", "P3D-5629167", "1.33", 14],
  ["Galaxy A22 / A31 / A32", "P3D-5629223", "1.50", 16],
  ["Galaxy A24", "P3D-5629231", "1.50", 17],
  ["Galaxy A30s", "P3D-7337050", "1.50", 1],
  ["Galaxy A33 5G", "P3D-5629278", "1.50", 99],
  ["Galaxy A35 / M35", "P3D-5629288", "1.50", 9],
  ["Galaxy A36", "P3D-5629289", "1.50", 13],
  ["Galaxy A51 / S20 FE", "P3D-5629310", "1.50", 46],
  ["Galaxy A52 / A53 / S20 FE", "P3D-5629319", "1.50", 40],
  ["Galaxy A53", "P3D-5629320", "1.50", 92],
  ["Galaxy A54", "P3D-5629325", "1.50", 167],
  ["Galaxy A55", "P3D-5629329", "1.50", 17],
  ["Galaxy A70", "P3D-5629348", "1.50", 9],
  ["Galaxy A80", "P3D-5629380", "1.50", 5],
  ["Galaxy A33 4G / A33 5G", "P3D-5629283", "1.50", 161],
  ["Galaxy A90", "P3D-5628987", "1.50", 1],
  ["Galaxy J4 Plus", "P3D-5630885", "1.50", 32],
  ["Galaxy J5 Prime", "P3D-5630908", "1.50", 57],
  ["Galaxy J5 Pro", "P3D-5630923", "1.50", 5],
  ["Galaxy J7", "P3D-5630961", "1.50", 4],
  ["Galaxy J7 Prime", "P3D-5630977", "1.50", 2],
  ["Galaxy J7 Pro", "P3D-5630995", "1.50", 5],
  ["Galaxy J8", "P3D-5631007", "1.50", 27],
  ["Galaxy M21s", "P3D-5631175", "1.50", 4],
  ["Galaxy M31", "P3D-5631185", "1.50", 15],
  ["Galaxy M32", "P3D-5631191", "1.50", 12],
  ["Galaxy M34", "P3D-5631194", "1.50", 5],
  ["Galaxy M51", "P3D-5631198", "1.50", 2],
  ["Galaxy M52", "P3D-5631203", "1.50", 4],
  ["Galaxy M53", "P3D-5631207", "1.50", 11],
  ["Galaxy M54 / M62", "P3D-5631214", "1.50", 11],
  ["Galaxy M62", "P3D-5631215", "1.50", 30],
  ["Galaxy A07", "P3D-11810374", "1.22", 19],
  ["Galaxy A37", "P3D-11810385", "1.22", 10],
  ["Galaxy S25", "P3D-8663257", "1.50", 8],
  ["Galaxy S8", "P3D-5632061", "1.50", 5],
  ["Galaxy S8 Plus", "P3D-5632064", "1.50", 19],
  ["Galaxy S9", "P3D-5632071", "1.50", 9],
  ["Galaxy S10", "P3D-5631960", "1.50", 16],
  ["Galaxy S10e", "P3D-5631962", "1.50", 6],
  ["Galaxy S10 Lite", "P3D-5631965", "1.50", 16],
  ["Galaxy S20", "P3D-5631989", "1.50", 27],
  ["Galaxy S20 Ultra", "P3D-5632004", "1.50", 10],
  ["Galaxy S21", "P3D-5632009", "1.50", 8],
  ["Galaxy S21 Ultra", "P3D-5632016", "1.50", 18],
  ["Galaxy S23 Ultra", "P3D-5632026", "1.50", 9],
  ["Galaxy S24", "P3D-5632030", "1.50", 5],
  ["Galaxy S24 Ultra", "P3D-5632033", "1.39", 13],
  ["Galaxy S25 Ultra", "P3D-5632039", "1.50", 16],
];

/**
 * Organiza as películas por marca (pedido da Thay, 13/12): 1 produto por marca, cada modelo é uma opção.
 * Venda no atacado R$ 5,00 (o "Venda R$ 20,00" do relatório é o preço do varejo). Estoque e custo vêm do relatório.
 * Os modelos Samsung que estavam na "PELICULA 3D" geral passam para este produto; os que repetem o relatório
 * (A20/A30 e A37) são desativados para não aparecerem duas vezes.
 */
export async function peliculas3dSamsung(db: PrismaClient) {
  const slug = "pelicula-3d-samsung";
  if (await db.product.findUnique({ where: { slug } })) return;
  const usados = new Set((await db.variant.findMany({ where: { sku: { in: SAMSUNG_3D.map((c) => c[1]) } }, select: { sku: true } })).map((v) => v.sku));
  if (usados.size) { console.log("Película 3D Samsung: SKUs já usados", [...usados].join(",")); return; }
  const cat = (await db.category.findUnique({ where: { slug: "pelicula-3d" } })) ?? (await db.category.findUnique({ where: { slug: "peliculas" } }));
  const name = "Película 3D Samsung";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name, slug, brand: "Samsung", department: "ACESSORIOS", categoryId: cat?.id ?? null,
        description: "Película de vidro 3D com borda preta para celulares Samsung Galaxy. Foto ilustrativa: a mesma imagem vale para todos os modelos. Escolha o modelo na lista.",
        status: "ACTIVE", isNew: true, showcase: true,
        images: { create: [{ url: "/produtos/pelicula-3d.webp", alt: "Películas 3D empilhadas (foto ilustrativa)", sortOrder: 0, isMain: true }] },
      },
    });
    for (const [model, sku, cost, stock] of SAMSUNG_3D) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: cost, wholesalePrice: "5.00", stock, minQty: Math.max(1, Math.min(4, stock)) } });
      if (stock) await tx.stockMovement.create({ data: { variantId: v.id, delta: stock, reason: "INITIAL" } });
    }
    // Modelos Samsung que estavam na película 3D geral (lista de 11/12).
    const nomes: Record<string, string> = { "P3D-SA16": "Galaxy A16 / A17", "P3D-SA27": "Galaxy A27", "P3D-SA20": "Galaxy A20 / A30", "P3D-SA37": "Galaxy A37" };
    const antigos = await tx.variant.findMany({ where: { sku: { in: Object.keys(nomes) } }, select: { id: true, sku: true, productId: true } });
    for (const v of antigos) {
      const repetido = v.sku === "P3D-SA20" || v.sku === "P3D-SA37";
      await tx.variant.update({ where: { id: v.id }, data: { productId: p.id, model: nomes[v.sku], ...(repetido ? { active: false } : {}) } });
    }
    for (const pid of new Set([p.id, ...antigos.map((a) => a.productId)])) {
      const q = await tx.product.findUniqueOrThrow({ where: { id: pid }, include: { variants: { where: { active: true } }, category: true } });
      const compat = q.variants.map((v) => v.model).filter((m): m is string => !!m);
      await tx.product.update({
        where: { id: pid },
        data: { compatibility: compat, searchText: normalize([q.name, q.brand, "pelicula vidro 3d tela", q.category?.name, ...compat, ...q.variants.map((v) => v.sku)].filter(Boolean).join(" ")) },
      });
    }
  });
  console.log("Produto cadastrado:", name, SAMSUNG_3D.length, "modelos");
}
