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
        const v = await tx.variant.create({ data: { productId: ja.id, sku, model, costPrice: cost, wholesalePrice: "4.70", stock: 10, minQty: 4 } });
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
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: cost, wholesalePrice: "4.70", stock: 10, minQty: 4 } });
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
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: cost, wholesalePrice: "4.70", stock, minQty: Math.max(1, Math.min(4, stock)) } });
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
// Apple: estoque do relatório da loja (13/12/2026). [modelo, sku, custo, estoque]
const APPLE_3D: [string, string, number, number][] = [
  ["iPhone 6 Plus / 6s Plus", "P3D-5628916", 1.5, 108],
  ["iPhone 6 / 6s", "P3D-5628734", 1.5, 55],
  ["iPhone 7 Plus / 8 Plus", "P3D-5628951", 1.5, 39],
  ["iPhone 12 Mini", "P3D-5628781", 1.5, 86],
  ["iPhone 12 / 12 Pro", "P3D-5631622", 1.5, 51],
  ["iPhone 13 Pro Max / 14 Plus", "P3D-5628838", 0.67, 9],
  ["iPhone 15", "P3D-5628878", 1.5, 11],
  ["iPhone 15 Pro", "P3D-5628880", 0.74, 13],
  ["iPhone XR / 11", "P3D-5630831", 1.5, 40],
  ["iPhone 14", "P3D-5631612", 1.5, 46],
  ["iPhone 14 Pro Max / 14 Plus", "P3D-8670461", 1.3, 25],
  ["iPhone X / XS / 11 Pro", "P3D-5632305", 1.5, 18],
  ["iPhone XS Max / 11 Pro Max", "P3D-5632342", 1.03, 14],
  ["iPhone 16 (3D grossa)", "P3D-10781351", 2.5, 7],
];

// Motorola: estoque do relatório da loja (13/12/2026). [modelo, sku, custo, estoque]
const MOTOROLA_3D: [string, string, number, number][] = [
  ["Moto E5 Play", "P3D-5630254", 1.5, 10],
  ["Moto E5 Plus", "P3D-5630259", 1.5, 4],
  ["Moto E6 Play", "P3D-5630264", 1.5, 74],
  ["Moto E6i", "P3D-5630275", 1.5, 20],
  ["Moto E6s", "P3D-5630276", 1.5, 8],
  ["Moto E7", "P3D-5630282", 1.5, 17],
  ["Moto E7 Plus", "P3D-5630284", 1.5, 9],
  ["Moto E13", "P3D-5630230", 1.5, 9],
  ["Moto E30 / E40", "P3D-5630244", 1.5, 10],
  ["Moto E32", "P3D-5630245", 1.5, 8],
  ["Moto Edge 20", "P3D-5630300", 1.5, 8],
  ["Moto Edge 30", "P3D-5630302", 1.5, 13],
  ["Moto Edge 30 Neo", "P3D-5630303", 1.5, 15],
  ["Moto G5", "P3D-5630563", 1.5, 11],
  ["Moto G5 Plus", "P3D-5630565", 1.5, 7],
  ["Moto G5s", "P3D-5630599", 1.5, 23],
  ["Moto G6", "P3D-5630614", 1.5, 50],
  ["Moto G6 Play", "P3D-5630618", 1.5, 30],
  ["Moto G6 Plus", "P3D-5630627", 1.5, 31],
  ["Moto G7 / G7 Plus", "P3D-5630644", 1.5, 323],
  ["Moto G7 Play", "P3D-5630648", 1.5, 1],
  ["Moto G7 Power", "P3D-5630660", 1.5, 25],
  ["Moto G8", "P3D-5630674", 1.5, 88],
  ["Moto G8 Play", "P3D-5630677", 1.5, 16],
  ["Moto G8 Plus", "P3D-5630686", 1.5, 4],
  ["Moto G8 Power", "P3D-5630691", 1.5, 56],
  ["Moto G8 Power Lite", "P3D-5630694", 1.5, 4],
  ["Moto G9", "P3D-5630715", 1.5, 2],
  ["Moto G9 Play", "P3D-5630717", 1.45, 66],
  ["Moto G9 Power", "P3D-5630730", 1.5, 4],
  ["Moto G10 / G30", "P3D-5630493", 1.5, 19],
  ["Moto G13", "P3D-5630499", 1.5, 22],
  ["Moto G23 / G53", "P3D-5630524", 1.5, 17],
  ["Moto G31", "P3D-5630534", 1.5, 27],
  ["Moto G32 / G73", "P3D-5630540", 1.44, 65],
  ["Moto G34", "P3D-5630541", 1.31, 14],
  ["Moto G40", "P3D-5630558", 1.5, 29],
  ["Moto G42", "P3D-5630560", 1.5, 18],
  ["Moto G50", "P3D-5630579", 1.5, 24],
  ["Moto G52", "P3D-5630582", 1.5, 3],
  ["Moto G60", "P3D-5630640", 1.5, 3],
  ["Moto G71 5G", "P3D-5630668", 1.5, 20],
  ["Moto G75", "P3D-5630672", 1.5, 8],
  ["Moto G100", "P3D-5630494", 1.5, 4],
  ["Moto G06", "P3D-12479283", 1.5, 15],
  ["Moto G36 / G56", "P3D-12479281", 1.5, 15],
  ["Moto One Vision", "P3D-5631367", 1.5, 28],
  ["Moto One Fusion Plus", "P3D-5631575", 1.5, 4],
  ["Moto One Hyper", "P3D-5631581", 1.5, 5],
  ["Moto One Macro", "P3D-5631584", 1.5, 2],
  ["Moto One Vision / One Action", "P3D-5631589", 1.5, 4],
  ["Moto Z2 Play", "P3D-5632345", 1.5, 10],
  ["Moto Z3 Play", "P3D-5632349", 1.5, 23],
];

// LG: estoque do relatório da loja (13/12/2026). [modelo, sku, custo, estoque]
const LG_3D: [string, string, number, number][] = [
  ["LG K8 Plus", "P3D-5631128", 1.5, 82],
  ["LG K9", "P3D-5631135", 1.5, 16],
  ["LG K10", "P3D-5631030", 1.5, 37],
  ["LG K10 2017", "P3D-5631021", 1.5, 60],
  ["LG K11 Plus", "P3D-5631041", 1.5, 26],
  ["LG K12", "P3D-5631046", 1.5, 18],
  ["LG K12 Prime", "P3D-5631055", 1.5, 35],
  ["LG K22", "P3D-5631061", 1.5, 68],
  ["LG K40S", "P3D-5631073", 1.5, 50],
  ["LG K42 / K52 / K62", "P3D-5631091", 1.5, 9],
  ["LG K50S", "P3D-5631094", 1.5, 8],
  ["LG K61", "P3D-5631113", 1.5, 20],
  ["LG K61S", "P3D-5631120", 1.5, 50],
  ["LG K62", "P3D-5631121", 1.5, 37],
];

// Realme: estoque do relatório da loja (13/12/2026). [modelo, sku, custo, estoque]
const REALME_3D: [string, string, number, number][] = [
  ["Realme C53 / C51 / Note 50 / C65", "P3D-5629462", 1.38, 25],
  ["Realme C55", "P3D-5629463", 1.5, 50],
  ["Realme C67", "P3D-5629466", 1.06, 28],
];

// Asus: estoque do relatório da loja (13/12/2026). [modelo, sku, custo, estoque]
const ASUS_3D: [string, string, number, number][] = [
  ["Zenfone Max Shot", "P3D-5631222", 1.5, 46],
];

// Xiaomi: estoque do relatório da loja (13/12/2026). [modelo, sku, custo, estoque]
const XIAOMI_3D: [string, string, number, number][] = [
  ["Redmi 6A", "P3D-5628920", 1.5, 66],
  ["Redmi 7A", "P3D-5628954", 1.5, 50],
  ["Mi 8 Lite", "P3D-5628960", 1.5, 10],
  ["Mi A2 Lite", "P3D-5629161", 1.5, 30],
  ["Mi 9", "P3D-5631306", 1.5, 15],
  ["Mi 8", "P3D-5631254", 1.5, 7],
  ["Mi 9 SE", "P3D-5631276", 1.5, 4],
  ["Mi 9T", "P3D-5631281", 1.5, 70],
  ["Mi 11 Lite", "P3D-5631244", 1.5, 20],
  ["Mi A2", "P3D-5631286", 1.5, 1],
  ["Mi Go", "P3D-5631296", 1.5, 4],
  ["Mi Play", "P3D-5631302", 1.5, 13],
  ["Redmi Note 5", "P3D-5631474", 1.5, 29],
  ["Redmi Note 6 Pro", "P3D-5631483", 1.5, 7],
  ["Redmi Note 7", "P3D-5631490", 1.5, 6],
  ["Redmi Note 7 / Note 8", "P3D-5631503", 1.33, 42],
  ["Redmi Note 8", "P3D-5631506", 1.5, 49],
  ["Redmi Note 8 Pro", "P3D-5631520", 1.5, 50],
  ["Redmi Note 9S", "P3D-5631551", 1.5, 21],
  ["Redmi Note 9T", "P3D-5631565", 1.5, 25],
  ["Redmi Note 10 Pro", "P3D-5631416", 1.5, 16],
  ["Redmi Note 10 Pro Max", "P3D-5631417", 1.5, 21],
  ["Redmi Note 12 Pro", "P3D-5631452", 1.5, 14],
  ["Redmi Note 12 / Poco X5", "P3D-5631456", 1.5, 40],
  ["Redmi Note 13 Pro", "P3D-5631463", 1.5, 21],
  ["Redmi 15C", "P3D-11810476", 1.22, 3],
  ["Poco C3", "P3D-5631804", 1.5, 30],
  ["Poco F3", "P3D-5631809", 1.5, 18],
  ["Poco M3 Pro", "P3D-5631815", 1.5, 34],
  ["Poco M5", "P3D-5631826", 1.5, 5],
  ["Poco X3 GT", "P3D-5631832", 1.5, 49],
  ["Poco X4 Pro", "P3D-5631842", 1.5, 30],
  ["Poco X7", "P3D-5631850", 1.5, 3],
  ["Pocofone F1", "P3D-5631854", 1.5, 12],
  ["Redmi 4X", "P3D-5631909", 1.5, 2],
  ["Redmi 5A", "P3D-5631912", 1.5, 1],
  ["Redmi 7", "P3D-5631919", 1.5, 8],
  ["Redmi 8A", "P3D-5631928", 1.5, 3],
  ["Redmi 9", "P3D-5631929", 1.5, 23],
  ["Redmi 9T", "P3D-5631936", 1.5, 3],
  ["Redmi 10", "P3D-5631887", 1.5, 13],
  ["Redmi 10 Prime", "P3D-5631888", 1.5, 25],
  ["Redmi 10A", "P3D-5631891", 1.5, 12],
  ["Redmi 13", "P3D-5631902", 1.5, 10],
  ["Redmi A1 / A2", "P3D-5631938", 1.5, 5],
  ["Redmi Note 13 4G", "P3D-12009780", 1.5, 4],
  ["Redmi A3 / Realme C61", "P3D-12009767", 1.5, 23],
];
type Antigo = { model: string; desativar?: boolean };

/** Película 3D de uma marca. Só cria se o produto não existir; move modelos antigos da película geral. */
async function pelicula3dMarca(db: PrismaClient, brand: string, rows: [string, string, number, number][], antigosMap: Record<string, Antigo> = {}) {
  const slug = "pelicula-3d-" + normalize(brand).replace(/[^a-z0-9]+/g, "-");
  if (await db.product.findUnique({ where: { slug } })) return;
  const usados = (await db.variant.findMany({ where: { sku: { in: rows.map((c) => c[1]) } }, select: { sku: true } })).map((v) => v.sku);
  if (usados.length) { console.log(`Película 3D ${brand}: SKUs já usados`, usados.join(",")); return; }
  const cat = (await db.category.findUnique({ where: { slug: "pelicula-3d" } })) ?? (await db.category.findUnique({ where: { slug: "peliculas" } }));
  const name = `Película 3D ${brand}`;
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name, slug, brand, department: "ACESSORIOS", categoryId: cat?.id ?? null,
        description: `Película de vidro 3D com borda preta para celulares ${brand}. Foto ilustrativa: a mesma imagem vale para todos os modelos. Escolha o modelo na lista.`,
        status: "ACTIVE", isNew: true, showcase: true,
        images: { create: [{ url: "/produtos/pelicula-3d.webp", alt: "Películas 3D empilhadas (foto ilustrativa)", sortOrder: 0, isMain: true }] },
      },
    });
    for (const [model, sku, cost, stock] of rows) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: cost, wholesalePrice: "4.70", stock, minQty: Math.max(1, Math.min(4, stock)) } });
      if (stock) await tx.stockMovement.create({ data: { variantId: v.id, delta: stock, reason: "INITIAL" } });
    }
    const antigos = await tx.variant.findMany({ where: { sku: { in: Object.keys(antigosMap) } }, select: { id: true, sku: true, productId: true } });
    for (const v of antigos) {
      const a = antigosMap[v.sku];
      await tx.variant.update({ where: { id: v.id }, data: { productId: p.id, model: a.model, ...(a.desativar ? { active: false } : {}) } });
    }
    for (const pid of new Set([p.id, ...antigos.map((a) => a.productId)])) {
      const q = await tx.product.findUniqueOrThrow({ where: { id: pid }, include: { variants: { where: { active: true } }, category: true } });
      const compat = q.variants.map((v) => v.model).filter((m): m is string => !!m);
      await tx.product.update({
        where: { id: pid },
        data: {
          compatibility: compat,
          searchText: normalize([q.name, q.brand, "pelicula vidro 3d tela", q.category?.name, ...compat, ...q.variants.map((v) => v.sku)].filter(Boolean).join(" ")),
          // A película 3D geral fica sem modelos depois de dividida por marca: some da loja (continua no painel).
          ...(pid !== p.id && compat.length === 0 && q.status === "ACTIVE" ? { status: "HIDDEN" as const } : {}),
        },
      });
    }
  });
  console.log("Produto cadastrado:", name, rows.length, "modelos");
}

export async function peliculas3dOutrasMarcas(db: PrismaClient) {
  await pelicula3dMarca(db, "Apple", APPLE_3D, {
    "P3D-IP12PM": { model: "iPhone 12 Pro Max" },
    "P3D-IP17": { model: "iPhone 17" },
    "P3D-IP17PM": { model: "iPhone 17 Pro Max / 18 Pro Max" },
    "P3D-IP12": { model: "iPhone 12 / 12 Pro (lista 11/12)", desativar: true },
    "P3D-IP15": { model: "iPhone 15 / 15 Pro (lista 11/12)", desativar: true },
    "3D1": { model: "XR/11 (criado no painel)", desativar: true },
  });
  await pelicula3dMarca(db, "Motorola", MOTOROLA_3D);
  await pelicula3dMarca(db, "Xiaomi", XIAOMI_3D, {
    "P3D-R13C": { model: "Redmi 13C" },
    "P3D-RN12": { model: "Redmi Note 12 (lista 11/12)", desativar: true },
  });
  await pelicula3dMarca(db, "LG", LG_3D);
  await pelicula3dMarca(db, "Realme", REALME_3D);
  await pelicula3dMarca(db, "Asus", ASUS_3D);
}

// Películas de cerâmica 9D Huang (relatório da loja de 12/12/2026). [modelo, sku, custo, estoque]
const CERAMICA_PRIVACIDADE: [string, string, number, number][] = [
  ["iPhone XR / 11", "CER-5632333", 3.5, 4],
  ["iPhone 12 / 12 Pro", "CER-5628803", 3.5, 5],
  ["iPhone 13 Pro Max", "CER-5628825", 3.75, 16],
  ["iPhone 15 / 15 Pro", "CER-10945530", 4.5, 12],
];
const CERAMICA_9D: [string, string, number, number][] = [
  ["iPhone 14 Pro Max", "CER-12459713", 3.5, 8],
  ["iPhone 17 Pro Max", "CER-12960757", 3.0, 24],
  ["Moto E15", "CER-10781474", 4.5, 3],
  ["Redmi Note 12 / Poco X5", "CER-12459738", 3.5, 8],
];

async function peliculaCeramica(db: PrismaClient, o: { slug: string; name: string; brand: string; description: string; image: string; alt: string; price: string; extra: string; rows: [string, string, number, number][] }) {
  if (await db.product.findUnique({ where: { slug: o.slug } })) return;
  const usados = (await db.variant.findMany({ where: { sku: { in: o.rows.map((c) => c[1]) } }, select: { sku: true } })).map((v) => v.sku);
  if (usados.length) { console.log(`${o.name}: SKUs já usados`, usados.join(",")); return; }
  const cat = (await db.category.findUnique({ where: { slug: "pelicula-ceramica" } })) ?? (await db.category.findUnique({ where: { slug: "peliculas" } }));
  const compat = o.rows.map((r) => r[0]);
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name: o.name, slug: o.slug, brand: o.brand, department: "ACESSORIOS", categoryId: cat?.id ?? null,
        description: o.description, status: "ACTIVE", isNew: true, showcase: true, compatibility: compat,
        searchText: normalize([o.name, o.brand, "pelicula ceramica 9d huang vidro tela", o.extra, cat?.name, ...compat, ...o.rows.map((r) => r[1])].filter(Boolean).join(" ")),
        images: { create: [{ url: o.image, alt: o.alt, sortOrder: 0, isMain: true }] },
      },
    });
    for (const [model, sku, cost, stock] of o.rows) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: cost, wholesalePrice: o.price, stock, minQty: Math.max(1, Math.min(4, stock)) } });
      if (stock) await tx.stockMovement.create({ data: { variantId: v.id, delta: stock, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", o.name, o.rows.length, "modelos");
}

/** Cerâmica 9D Huang (13/12): privacidade a R$ 9,99 (pedido da Thay) e a comum no mesmo preço. */
export async function peliculasCeramica(db: PrismaClient) {
  await peliculaCeramica(db, {
    slug: "pelicula-ceramica-privacidade", name: "Película Cerâmica 9D Privacidade", brand: "Huang", price: "9.50",
    description: "Película de cerâmica 9D fosca com privacidade: quem está do lado não vê a tela. Flexível, não estilhaça, borda preta. Escolha o modelo na lista.",
    image: "/produtos/pelicula-ceramica-privacidade.webp", alt: "Película cerâmica 9D Huang Privacidade", extra: "privacidade fosca antiespiao anti espiao", rows: CERAMICA_PRIVACIDADE,
  });
  await peliculaCeramica(db, {
    slug: "pelicula-ceramica-9d", name: "Película Cerâmica 9D", brand: "Huang", price: "9.50",
    description: "Película de cerâmica 9D com borda preta. Flexível, não estilhaça. Foto ilustrativa: escolha o modelo na lista.",
    image: "/produtos/pelicula-ceramica-9d.webp", alt: "Películas cerâmica 9D Huang (foto ilustrativa)", extra: "", rows: CERAMICA_9D,
  });
}

// Capas de veludo (relatório da loja de 12/12/2026). [modelo, sku, custo, estoque, código de barras]
const VEL_APPLE: [string, string, number, number, string | null][] = [
  ["iPhone 6 Plus", "VEL-5628911", 4.0, 1, "200010144"],
  ["iPhone 7 Plus / 8 Plus", "VEL-5628942", 4.0, 19, "200199030"],
  ["iPhone 11", "VEL-5628777", 4.0, 9, "200455259"],
  ["iPhone 11 Pro Max", "VEL-5628767", 4.0, 15, "200419497"],
  ["iPhone 12 Pro Max", "VEL-5628796", 4.0, 6, "200669434"],
  ["iPhone 13 Pro", "VEL-5628842", 4.0, 30, "200981987"],
  ["iPhone 13 Pro Max", "VEL-5628836", 4.0, 34, "200954479"],
  ["iPhone 14 Pro Max", "VEL-5628869", 4.0, 9, "200004471"],
  ["iPhone 12 Pro", "VEL-5630838", 4.0, 23, "200129556"],
  ["iPhone 6 / 6s", "VEL-5630810", 4.0, 9, "200757087"],
  ["iPhone 7", "VEL-5630823", 4.0, 20, "200601847"],
  ["iPhone 12", "VEL-5630794", 4.0, 23, "200372532"],
  ["iPhone X / XS", "VEL-5630826", 4.0, 44, "200102917"],
  ["iPhone XR", "VEL-5632329", 4.0, 7, "200225807"],
  ["iPhone XS Max", "VEL-5632340", 4.0, 10, "200104447"],
];
const VEL_LG: [string, string, number, number, string | null][] = [
  ["LG K8 Plus", "VEL-5631131", 4.0, 54, "200787411"],
  ["LG K9", "VEL-5631140", 4.0, 6, "200359311"],
  ["LG K10 2016", "VEL-5631018", 4.0, 12, "200851174"],
  ["LG K10 2017", "VEL-5631028", 4.0, 11, "200022819"],
  ["LG K11", "VEL-5631044", 4.0, 17, "200557694"],
  ["LG K12 / K12 Plus", "VEL-5631060", 4.0, 5, "200542140"],
  ["LG K40S", "VEL-5631079", 4.0, 8, "200729947"],
  ["LG K41S / K51S", "VEL-5631089", 4.0, 10, "200069654"],
  ["LG K42", "VEL-5631090", 4.0, 11, "200532813"],
  ["LG K50S", "VEL-5631099", 4.0, 25, "200552033"],
  ["LG K52", "VEL-5631109", 4.0, 6, "200723488"],
  ["LG K61", "VEL-5631118", 4.0, 17, "200448930"],
  ["LG K62", "VEL-5631124", 4.0, 6, "200409719"],
];
const VEL_MOTOROLA: [string, string, number, number, string | null][] = [
  ["Moto E5 Play", "VEL-5630257", 4.0, 12, "200152769"],
  ["Moto E6 Play", "VEL-5630268", 4.0, 11, "200618548"],
  ["Moto E7", "VEL-5630297", 4.0, 22, "200480053"],
  ["Moto E7 Plus", "VEL-5630290", 4.0, 11, "200269177"],
  ["Moto E7 Power", "VEL-5630294", 4.0, 1, "200812151"],
  ["Moto E20", "VEL-5630236", 4.0, 12, "200682396"],
  ["Moto E22", "VEL-5630242", 4.0, 19, "200677897"],
  ["Moto E32", "VEL-5630247", 4.0, 68, "200734460"],
  ["Moto E40", "VEL-10961112", 2.8, 8, "200338651"],
  ["Moto Edge 20", "VEL-5630301", 4.0, 10, "200689890"],
  ["Moto Edge 30", "VEL-5630305", 4.0, 33, "200676319"],
  ["Moto Edge 30 Neo", "VEL-5630304", 4.0, 11, "200738680"],
  ["Moto Edge 40", "VEL-5630307", 4.0, 7, "200940601"],
  ["Moto Edge 40 Neo", "VEL-5630306", 4.0, 4, "200226149"],
  ["Moto Edge 50", "VEL-7675231", 4.0, 9, "200963204"],
  ["Moto Edge 60", "VEL-8564653", 4.0, 7, "200769257"],
  ["Moto Edge 60 Neo", "VEL-10961539", 2.8, 10, "200534824"],
  ["Moto Edge 70", "VEL-10961504", 2.8, 3, "200328935"],
  ["Moto G3", "VEL-5630530", 4.0, 16, "200545783"],
  ["Moto G4", "VEL-5630556", 4.0, 1, "200103983"],
  ["Moto G5", "VEL-5630577", 4.0, 14, "200214412"],
  ["Moto G05", "VEL-5630481", 3.22, 12, "200813646"],
  ["Moto G5S", "VEL-5630574", 4.0, 27, "200599557"],
  ["Moto G5S Plus", "VEL-5630607", 4.0, 9, "200815169"],
  ["Moto G6", "VEL-5630638", 4.0, 6, "200624310"],
  ["Moto G6 Play", "VEL-5630625", 4.0, 1, "200907659"],
  ["Moto G6 Plus", "VEL-5630633", 4.0, 5, "200810454"],
  ["Moto G7 Play", "VEL-5630656", 4.0, 29, "200631851"],
  ["Moto G7 Plus", "VEL-5630659", 4.0, 8, "200817064"],
  ["Moto G7 Power", "VEL-5630663", 4.0, 7, "200296609"],
  ["Moto G7 / G7 Plus", "VEL-5630667", 4.0, 8, "200850313"],
  ["Moto G8", "VEL-5630709", 4.0, 1, "200952932"],
  ["Moto G8 Play", "VEL-5630684", 4.0, 2, "200271279"],
  ["Moto G8 Plus", "VEL-5630689", 4.0, 5, "200377360"],
  ["Moto G8 Power", "VEL-5630705", 4.0, 40, "200278230"],
  ["Moto G8 Power Lite", "VEL-5630700", 4.0, 24, "200538037"],
  ["Moto G9 Plus", "VEL-5630728", 4.0, 17, "200746197"],
  ["Moto G9 Power", "VEL-5630736", 4.0, 10, "200698632"],
  ["Moto G10", "VEL-7675245", 4.0, 20, "200333182"],
  ["Moto G14", "VEL-5630505", 4.0, 13, "200646596"],
  ["Moto G15", "VEL-5630507", 4.0, 17, "200217598"],
  ["Moto G17", "VEL-10960923", 2.8, 7, "200303000"],
  ["Moto G22", "VEL-12428112", 3.0, 6, null],
  ["Moto G23", "VEL-5630523", 4.0, 14, "200991054"],
  ["Moto G24", "VEL-12428109", 4.0, 20, "200021478"],
  ["Moto G31", "VEL-5630536", 4.0, 3, "200637846"],
  ["Moto G32", "VEL-5630539", 4.0, 2, "200528151"],
  ["Moto G34 / G45", "VEL-12428024", 4.0, 17, "200835143"],
  ["Moto G35", "VEL-12428039", 3.0, 8, null],
  ["Moto G37", "VEL-12428020", 3.0, 3, null],
  ["Moto G40 Fusion", "VEL-5630559", 4.0, 4, "200110110"],
  ["Moto G50", "VEL-5630581", 4.0, 10, "200142630"],
  ["Moto G50 5G", "VEL-5630580", 4.0, 49, "200848365"],
  ["Moto G52", "VEL-5630584", 4.0, 8, "200407616"],
  ["Moto G54", "VEL-5630593", 4.0, 19, "200854748"],
  ["Moto G56", "VEL-10960956", 2.8, 6, "200517247"],
  ["Moto G60", "VEL-5630642", 4.0, 17, "200618630"],
  ["Moto G60S", "VEL-5630643", 4.0, 1, "200595245"],
  ["Moto G73", "VEL-5630671", 4.0, 8, "200306001"],
  ["Moto G75", "VEL-5630673", 4.0, 11, "200026923"],
  ["Moto G82 / G52", "VEL-5630711", 4.0, 74, "200736921"],
  ["Moto G84", "VEL-5630713", 4.0, 4, "200753683"],
  ["Moto G85", "VEL-5630714", 4.0, 12, "200719924"],
  ["Moto One", "VEL-5631365", 4.0, 17, "200974019"],
  ["Moto One Hyper", "VEL-5631361", 4.0, 44, "200207797"],
  ["Moto One Vision", "VEL-5631369", 4.0, 25, "200715797"],
  ["Moto Z2 Play", "VEL-5631376", 4.0, 12, "200491318"],
  ["Moto One Action", "VEL-7675209", 4.0, 10, "200398631"],
  ["Moto One Fusion", "VEL-5631579", 4.0, 8, "200734798"],
  ["Moto Z3 Play", "VEL-5632350", 4.0, 11, "200593104"],
];
const VEL_REALME: [string, string, number, number, string | null][] = [
  ["Realme C55", "VEL-8564695", 4.0, 20, "200780634"],
  ["Realme C63", "VEL-6085359", 3.08, 10, "200098739"],
  ["Realme C65", "VEL-5629465", 4.0, 2, "200393865"],
];
const VEL_SAMSUNG: [string, string, number, number, string | null][] = [
  ["Galaxy A01", "VEL-5629007", 4.0, 6, "200895499"],
  ["Galaxy A01 Core", "VEL-5629002", 4.0, 31, "200325873"],
  ["Galaxy A02", "VEL-5629018", 4.0, 6, "200165608"],
  ["Galaxy A02s", "VEL-5629710", 4.0, 102, "200653556"],
  ["Galaxy A03 Core", "VEL-5629038", 4.0, 1, "200546117"],
  ["Galaxy A03s", "VEL-12428110", 3.0, 6, null],
  ["Galaxy A04s", "VEL-5629068", 4.0, 5, "200937311"],
  ["Galaxy A05", "VEL-5629070", 2.5, 8, "200268859"],
  ["Galaxy A10s", "VEL-5629711", 4.0, 59, "200291697"],
  ["Galaxy A11", "VEL-5629122", 4.0, 4, "200960074"],
  ["Galaxy A12 / M12", "VEL-5629135", 4.0, 4, "200596006"],
  ["Galaxy A13 4G", "VEL-5629138", 4.0, 34, "200621975"],
  ["Galaxy A20 / A30", "VEL-12428108", 4.0, 17, "200786988"],
  ["Galaxy A20e", "VEL-5629180", 4.0, 5, "200380186"],
  ["Galaxy A20s", "VEL-5629189", 4.0, 20, "200743158"],
  ["Galaxy A21", "VEL-5629198", 4.0, 11, "200105314"],
  ["Galaxy A21s", "VEL-12428118", 4.0, 9, "200944616"],
  ["Galaxy A22 4G", "VEL-5629213", 4.0, 2, "200039503"],
  ["Galaxy A23", "VEL-5629229", 4.0, 4, "200685724"],
  ["Galaxy A24", "VEL-5629233", 4.0, 14, "200306643"],
  ["Galaxy A25", "VEL-5629235", 4.0, 6, "200025476"],
  ["Galaxy A26", "VEL-5629236", 4.0, 3, "200964898"],
  ["Galaxy A30", "VEL-5629239", 4.0, 16, "200688282"],
  ["Galaxy A30s", "VEL-5629712", 4.0, 30, "200580739"],
  ["Galaxy A30s / A50", "VEL-12428047", 4.0, 48, "200797786"],
  ["Galaxy A31", "VEL-5629713", 4.0, 30, "200345406"],
  ["Galaxy A32 4G", "VEL-5629268", 4.0, 35, "200178165"],
  ["Galaxy A32 5G", "VEL-5629271", 4.0, 1, "200481517"],
  ["Galaxy A33", "VEL-5629282", 4.0, 31, "200059815"],
  ["Galaxy A33 5G", "VEL-5629279", 4.0, 17, "200686721"],
  ["Galaxy A36 5G", "VEL-6085365", 4.0, 3, "200145204"],
  ["Galaxy A50", "VEL-5629302", 4.0, 7, "200669571"],
  ["Galaxy A51", "VEL-5629714", 4.0, 24, "200908786"],
  ["Galaxy A52", "VEL-5629316", 4.0, 9, "200657820"],
  ["Galaxy A52 5G", "VEL-5629311", 4.0, 32, "200054711"],
  ["Galaxy A53", "VEL-5629324", 4.0, 7, "200015514"],
  ["Galaxy A54", "VEL-6085364", 4.0, 6, "200700496"],
  ["Galaxy A55 5G", "VEL-6085367", 4.0, 9, "200951546"],
  ["Galaxy A56", "VEL-8564803", 4.0, 5, "200952383"],
  ["Galaxy A71", "VEL-5629362", 4.0, 23, "200526201"],
  ["Galaxy A72", "VEL-5629369", 4.0, 16, "200587233"],
  ["Galaxy A73 5G", "VEL-5629370", 4.0, 11, "200340258"],
  ["Galaxy A82", "VEL-5629384", 4.0, 12, "200322933"],
  ["Galaxy A82 5G", "VEL-5629385", 4.0, 12, "200120461"],
  ["Galaxy J1 2016", "VEL-5630842", 4.0, 1, "200461335"],
  ["Galaxy J2 Core", "VEL-5630862", 4.0, 30, "200314051"],
  ["Galaxy J2 Prime", "VEL-5630870", 4.0, 18, "200832289"],
  ["Galaxy J4", "VEL-5630897", 4.0, 10, "200664347"],
  ["Galaxy J4 Plus", "VEL-5630893", 4.0, 30, "200395234"],
  ["Galaxy J5", "VEL-5630935", 4.0, 9, "200738666"],
  ["Galaxy J5 Metal", "VEL-5630907", 4.0, 7, "200253213"],
  ["Galaxy J5 Pro", "VEL-5630931", 4.0, 8, "200063874"],
  ["Galaxy J6 Plus", "VEL-5630951", 4.0, 6, "200553443"],
  ["Galaxy J7", "VEL-5631005", 4.0, 2, "200692111"],
  ["Galaxy J7 Metal", "VEL-5630973", 4.0, 11, "200149387"],
  ["Galaxy J7 Prime", "VEL-5630991", 4.0, 20, "200794778"],
  ["Galaxy J7 Pro", "VEL-5631001", 4.0, 4, "200776378"],
  ["Galaxy J8", "VEL-5631014", 4.0, 8, "200264615"],
  ["Galaxy M11", "VEL-5631166", 4.0, 13, "200586069"],
  ["Galaxy M13", "VEL-5631168", 4.0, 1, "200547381"],
  ["Galaxy M21s / M31", "VEL-5631180", 4.0, 2, "200224510"],
  ["Galaxy M31", "VEL-5631189", 4.0, 32, "200708850"],
  ["Galaxy M32", "VEL-5631192", 4.0, 4, "200707051"],
  ["Galaxy M34 5G", "VEL-5631195", 4.0, 3, "200925448"],
  ["Galaxy M51", "VEL-5631201", 4.0, 7, "200520087"],
  ["Galaxy M52 5G", "VEL-5631204", 4.0, 4, "200728841"],
  ["Galaxy M53", "VEL-5631210", 4.0, 2, "200253947"],
  ["Galaxy M62", "VEL-5631219", 4.0, 20, "200709604"],
  ["Galaxy S8", "VEL-5632067", 4.0, 10, "200360706"],
  ["Galaxy S9 Plus", "VEL-5632079", 4.0, 6, "200539393"],
  ["Galaxy S10", "VEL-5631977", 4.0, 13, "200102856"],
  ["Galaxy S10 Lite", "VEL-5631968", 4.0, 1, "200170572"],
  ["Galaxy S10 Plus", "VEL-5631974", 4.0, 8, "200363301"],
  ["Galaxy S10e", "VEL-5631979", 4.0, 4, "200982311"],
  ["Galaxy S20", "VEL-5632007", 4.0, 2, "200039084"],
  ["Galaxy S20 FE", "VEL-5631999", 4.0, 50, "200463988"],
  ["Galaxy S21", "VEL-5632019", 4.0, 12, "200401270"],
  ["Galaxy S21 FE", "VEL-5632012", 4.0, 9, "200779157"],
  ["Galaxy S21 Ultra", "VEL-5632018", 4.0, 18, "200955391"],
  ["Galaxy S22", "VEL-5632021", 3.67, 28, "200449913"],
  ["Galaxy S22 Ultra", "VEL-5632020", 4.0, 14, "200216997"],
  ["Galaxy S23", "VEL-5632029", 2.29, 6, "200615981"],
  ["Galaxy S23 FE", "VEL-5632024", 3.68, 25, "200198019"],
  ["Galaxy S23 Plus", "VEL-5632025", 4.0, 3, "200427126"],
  ["Galaxy S23 Ultra", "VEL-5632028", 4.0, 4, "200084466"],
  ["Galaxy S24", "VEL-5632036", 4.0, 9, "200645551"],
  ["Galaxy S24 FE", "VEL-5632032", 3.72, 29, "200959726"],
  ["Galaxy S24 Ultra", "VEL-12428106", 4.0, 11, "200935287"],
  ["Galaxy S25 FE", "VEL-5632038", 4.0, 3, "200646428"],
  ["Galaxy S25 Ultra", "VEL-5632040", 2.5, 4, "200598994"],
];
const VEL_XIAOMI: [string, string, number, number, string | null][] = [
  ["Redmi 7A", "VEL-5628958", 4.0, 3, "200079318"],
  ["Redmi 8A", "VEL-5628967", 4.0, 43, "200398372"],
  ["Redmi 13C", "VEL-12427996", 3.0, 3, null],
  ["Redmi 14C", "VEL-12428111", 3.0, 7, null],
  ["Poco M3 Pro", "VEL-5631182", 4.0, 98, "200040707"],
  ["Poco M7 Pro", "VEL-10961406", 2.8, 5, "200299280"],
  ["Mi 8", "VEL-5631265", 4.0, 27, "200793863"],
  ["Mi 8 Lite", "VEL-5631261", 4.0, 8, "200282190"],
  ["Mi 9 Lite", "VEL-5631271", 4.0, 19, "200519319"],
  ["Mi 9 SE", "VEL-5631280", 4.0, 7, "200338170"],
  ["Mi 10T", "VEL-5631242", 4.0, 6, "200393353"],
  ["Mi 11", "VEL-5631249", 4.0, 5, "200284415"],
  ["Mi 11 Lite", "VEL-5631246", 4.0, 37, "200615165"],
  ["Mi 13 Lite", "VEL-5631250", 4.0, 19, "200741819"],
  ["Redmi Note 7", "VEL-5631501", 4.0, 2, "200158464"],
  ["Redmi Note 7 Pro", "VEL-5628744", 4.0, 26, "200099453"],
  ["Redmi Note 8 Pro", "VEL-5631524", 4.0, 11, "200274942"],
  ["Redmi Note 9", "VEL-5631548", 4.0, 9, "200119830"],
  ["Redmi Note 9T", "VEL-5631567", 4.0, 4, "200827087"],
  ["Redmi Note 10", "VEL-12428123", 4.0, 89, "200881737"],
  ["Redmi Note 10 4G", "VEL-5631402", 4.0, 4, "200660127"],
  ["Redmi Note 10 5G", "VEL-5631405", 4.0, 22, "200588452"],
  ["Redmi Note 10 Pro", "VEL-5631422", 4.0, 33, "200095127"],
  ["Redmi Note 10 Pro Max", "VEL-5631418", 4.0, 11, "200608723"],
  ["Redmi Note 10 / 10S", "VEL-5631429", 4.0, 53, "200679662"],
  ["Redmi Note 11", "VEL-12428057", 3.0, 3, null],
  ["Redmi Note 11 Prime", "VEL-5631439", 4.0, 5, "200414454"],
  ["Redmi Note 12", "VEL-12428114", 3.0, 3, null],
  ["Redmi Note 12 5G", "VEL-5631450", 4.0, 93, "200077901"],
  ["Redmi Note 12 Pro 4G", "VEL-5631457", 4.0, 30, "200388458"],
  ["Redmi Note 12S", "VEL-5631459", 4.0, 10, "200851433"],
  ["Redmi Note 13 4G", "VEL-5631461", 4.0, 4, "200562216"],
  ["Redmi Note 13 Pro 4G", "VEL-5631466", 4.0, 6, "200219288"],
  ["Redmi Note 13 Pro 5G", "VEL-5631468", 3.45, 22, "200035512"],
  ["Redmi Note 14S", "VEL-5632291", 4.0, 11, "200382029"],
  ["Redmi Note 15", "VEL-12428116", 3.0, 4, null],
  ["Redmi Note 15 Pro", "VEL-12428013", 3.0, 7, null],
  ["Poco C3", "VEL-5631806", 4.0, 52, "200556031"],
  ["Poco F3", "VEL-5631810", 4.0, 3, "200833385"],
  ["Poco F4 GT", "VEL-5631811", 4.0, 9, "200854410"],
  ["Poco M3", "VEL-5631819", 4.0, 23, "200350745"],
  ["Poco M4 5G Pro", "VEL-5631821", 4.0, 62, "200382142"],
  ["Poco M4 Pro 4G", "VEL-5631823", 4.0, 7, "200489339"],
  ["Poco M5 4G", "VEL-5631827", 4.0, 3, "200171999"],
  ["Poco X3", "VEL-5631838", 4.0, 41, "200418971"],
  ["Poco X3 GT 5G", "VEL-5631833", 4.0, 2, "200322971"],
  ["Poco X3 Pro", "VEL-5631836", 4.0, 1, "200418452"],
  ["Poco X3 / X3 Pro", "VEL-5631840", 4.0, 10, "200660509"],
  ["Poco X4 Pro 5G", "VEL-5631843", 4.0, 2, "200172842"],
  ["Poco X6", "VEL-5631849", 4.0, 1, "200618128"],
  ["Poco X6 Pro", "VEL-12428001", 3.0, 7, null],
  ["Poco X7", "VEL-5631852", 4.0, 7, "200973678"],
  ["Redmi 9", "VEL-5631932", 4.0, 17, "200473321"],
  ["Redmi 10", "VEL-5631890", 4.0, 27, "200594934"],
  ["Redmi 10 / 10 Prime", "VEL-5745778", 4.0, 10, "200067957"],
  ["Redmi 10A", "VEL-5631893", 4.0, 13, "200657363"],
  ["Redmi 12", "VEL-12428064", 3.0, 3, null],
  ["Redmi 12C", "VEL-12428052", 3.0, 7, null],
  ["Redmi 13", "VEL-5631905", 4.0, 16, "200515083"],
  ["Redmi 13 4G", "VEL-5631903", 4.0, 1, "200643304"],
  ["Redmi 14", "VEL-8500708", 4.0, 11, "200328386"],
  ["Redmi A1 Plus / Poco C51", "VEL-5631937", 4.0, 47, "200840048"],
  ["Redmi A1 / A2", "VEL-5631939", 4.0, 2, "200862231"],
  ["Redmi A3", "VEL-5631942", 4.0, 8, "200292823"],
  ["Redmi A05", "VEL-10961331", 2.8, 9, "200303925"],
  ["Xiaomi 12", "VEL-5632311", 4.0, 15, "200229836"],
];

/** Capa de veludo de uma marca. Preço da Thay (15/12): R$ 7,99; acima de 5 peças R$ 7,50; acima de 10 R$ 6,99 (faixas por modelo). */
async function capaVeludoMarca(db: PrismaClient, brand: string, catSlug: string, rows: [string, string, number, number, string | null][]) {
  const slug = "capa-veludo-" + normalize(brand).replace(/[^a-z0-9]+/g, "-");
  if (await db.product.findUnique({ where: { slug } })) return;
  const usados = (await db.variant.findMany({ where: { sku: { in: rows.map((c) => c[1]) } }, select: { sku: true } })).map((v) => v.sku);
  if (usados.length) { console.log(`Capa de veludo ${brand}: SKUs já usados`, usados.join(",")); return; }
  const cat = (await db.category.findUnique({ where: { slug: catSlug } })) ?? (await db.category.findUnique({ where: { slug: "capas-e-cases-premium" } }));
  const name = `Capa de Veludo ${brand}`;
  const compat = rows.map((r) => r[0]);
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name, slug, brand, department: "ACESSORIOS", categoryId: cat?.id ?? null,
        description: `Capa de silicone com interior aveludado para celulares ${brand}. Escolha o modelo na lista. Preço cai a partir de 6 e de 11 peças do mesmo modelo.`,
        status: "ACTIVE", isNew: true, showcase: false, compatibility: compat,
        searchText: normalize([name, brand, "capa case veludo aveludada silicone", cat?.name, ...compat, ...rows.map((r) => r[1])].filter(Boolean).join(" ")),
      },
    });
    for (const [model, sku, cost, stock, barcode] of rows) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, barcode, costPrice: cost, wholesalePrice: "7.99", stock, minQty: 1, priceTiers: { create: [{ minQty: 6, price: "7.50" }, { minQty: 11, price: "6.99" }] } } });
      if (stock) await tx.stockMovement.create({ data: { variantId: v.id, delta: stock, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, rows.length, "modelos");
}

export async function capasVeludo(db: PrismaClient) {
  await capaVeludoMarca(db, "Apple", "cases-iphone", VEL_APPLE);
  await capaVeludoMarca(db, "Samsung", "cases-samsung", VEL_SAMSUNG);
  await capaVeludoMarca(db, "Motorola", "cases-outras-marcas", VEL_MOTOROLA);
  await capaVeludoMarca(db, "Xiaomi", "cases-outras-marcas", VEL_XIAOMI);
  await capaVeludoMarca(db, "LG", "cases-outras-marcas", VEL_LG);
  await capaVeludoMarca(db, "Realme", "cases-outras-marcas", VEL_REALME);
}

/**
 * Fotos das capas de veludo (enviadas pela Thay em 15/12). Só age em produto sem nenhuma foto,
 * para nunca mexer no que foi editado no painel. A foto 1 mostra um Samsung (câmera tripla):
 * só é a principal na Samsung. Nas outras marcas a principal é a cartela de cores.
 */
export async function fotosCapasVeludo(db: PrismaClient) {
  const FOTO = { url: "/produtos/capa-veludo-1.webp", alt: "Capas de veludo em várias cores (foto ilustrativa)" };
  const CORES = { url: "/produtos/capa-veludo-cores.webp", alt: "Cartela de cores das capas de veludo" };
  const produtos = await db.product.findMany({
    where: { slug: { startsWith: "capa-veludo-" } },
    select: { id: true, slug: true, _count: { select: { images: true } } },
  });
  for (const p of produtos) {
    if (p._count.images) continue;
    const fotos = p.slug === "capa-veludo-samsung" ? [FOTO, CORES] : [CORES];
    await db.$transaction([
      db.productImage.createMany({ data: fotos.map((f, i) => ({ productId: p.id, ...f, sortOrder: i, isMain: i === 0 })) }),
      db.product.update({ where: { id: p.id }, data: { showcase: true } }),
    ]);
    console.log(`Fotos da ${p.slug}: ${fotos.length}, vitrine ligada`);
  }
}

/**
 * Carregador H'Maston 30W USB-C (Thay, 15/12): 2 versões, 10 un. cada, custo R$ 14,50.
 * 1 a 6 un. R$ 34,99; acima de 6 (7+) R$ 29,99. A foto é da versão com cabo Lightning.
 */
const HMASTON_PRECO_1_A_6 = "34.99";
const HMASTON: [string, string][] = [
  ["Fonte 30W + cabo USB-C para USB-C", "HMA-30W-CC"],
  ["Fonte 30W + cabo USB-C para Lightning", "HMA-30W-CL"],
];

export async function carregadorHmaston(db: PrismaClient) {
  const slug = "carregador-hmaston-30w-usb-c";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku: { in: HMASTON.map((c) => c[1]) } } })) return;
  const cat = await db.category.findUnique({ where: { slug: "fontes-e-carregadores" } });
  const name = "Carregador H'Maston 30W USB-C";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "H'Maston",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Fonte H'Maston USB-C de 30W com cabo. Escolha na lista o cabo: USB-C para USB-C (Android e iPhone 15 em diante) ou USB-C para Lightning (iPhone até o 14). A foto mostra a versão com cabo Lightning.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "hmaston h maston carregador fonte 30w usb-c tipo c type-c lightning iphone turbo", cat?.name, ...HMASTON.flat()].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/carregador-hmaston-30w-lightning.webp", alt: "Carregador H'Maston 30W USB-C com cabo Lightning e caixa", sortOrder: 0, isMain: true }] },
      },
    });
    for (const [model, sku] of HMASTON) {
      const v = await tx.variant.create({
        data: { productId: p.id, sku, model, costPrice: "14.50", wholesalePrice: HMASTON_PRECO_1_A_6, stock: 10, minQty: 1, priceTiers: { create: [{ minQty: 7, price: "29.99" }] } },
      });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 10, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, HMASTON.length, "versões");
}

/**
 * Case de silicone iPhone (Thay, 16/12): XR em diante + 7 Plus e 8 Plus, 10 un. por modelo (cores variadas,
 * sem estoque por cor). R$ 12; acima de 6 (7+) R$ 11; acima de 10 (11+) R$ 10.
 * A foto é a cartela de cores que a Thay mandou, como representação (ela decidiu manter a logo).
 */
const CSI: [string, string][] = [
  ["iPhone 7 Plus", "CSI-7PLUS"], ["iPhone 8 Plus", "CSI-8PLUS"],
  ...MODELOS.map(([m, sku]) => [m, sku.replace(/^TA-/, "CSI-")] as [string, string]),
  ["iPhone 16 Plus", "CSI-16PLUS"],
];

export async function caseSiliconeIphone(db: PrismaClient) {
  const slug = "case-silicone-iphone";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku: { in: CSI.map((c) => c[1]) } } })) return;
  const cat = await db.category.findUnique({ where: { slug: "cases-iphone" } });
  const name = "Case de Silicone iPhone";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "Apple",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Case de silicone para iPhone, em várias cores. A foto mostra as cores que costumam ter. Escolha os modelos e as quantidades e escreva as cores que prefere no campo de observações do pedido. A gente confirma as cores no WhatsApp.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "case capa capinha silicone iphone colorida cores", cat?.name, ...CSI.flat()].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/case-silicone-iphone-cores.webp", alt: "Cases de silicone para iPhone em várias cores (foto ilustrativa)", sortOrder: 0, isMain: true }] },
      },
    });
    for (const [model, sku] of CSI) {
      const v = await tx.variant.create({
        data: { productId: p.id, sku, model, wholesalePrice: "12.00", stock: 10, minQty: 1, priceTiers: { create: [{ minQty: 7, price: "11.00" }, { minQty: 11, price: "10.00" }] } },
      });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 10, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, CSI.length, "modelos");
}

/**
 * Capa magnética texturizada Galaxy S26 (Thay, 18/12): fotos tiradas na loja, 10 un., atacado R$ 55.
 * Cores das fotos: azul-marinho, caramelo e preto (sem divisão de estoque por cor).
 */
const S26MAG: [string, string, number][] = [["Galaxy S26", "S26MAG-S26", 10]];

export async function capaMagneticaS26(db: PrismaClient) {
  const slug = "capa-magnetica-texturizada-galaxy-s26";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku: { in: S26MAG.map((c) => c[1]) } } })) return;
  const cat = await db.category.findUnique({ where: { slug: "cases-samsung" } });
  const name = "Capa Magnética Texturizada Galaxy S26";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "Samsung",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Capa texturizada com anel magnético e moldura de metal na câmera. Cores: azul-marinho, caramelo e preto. Escreva as cores que prefere no campo de observações do pedido. A gente confirma no WhatsApp.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "capa case capinha magnetica magsafe ima texturizada samsung galaxy s26 azul marinho caramelo preto", cat?.name, ...S26MAG.map((c) => `${c[0]} ${c[1]}`)].filter(Boolean).join(" ")),
        images: {
          create: [
            { url: "/produtos/case-magnetica-s26-1.webp", alt: "Capas magnéticas texturizadas azul-marinho, caramelo e preta", sortOrder: 0, isMain: true },
            { url: "/produtos/case-magnetica-s26-2.webp", alt: "Capas magnéticas texturizadas vistas de lado", sortOrder: 1 },
          ],
        },
      },
    });
    for (const [model, sku, stock] of S26MAG) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, wholesalePrice: "55.00", stock, minQty: 1 } });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: stock, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, S26MAG.length, "modelo(s)");
}

/**
 * Case Premium Couro ELLEF (Thay, 19/12): marca ELLEF (a caixa diz "ELEF"; a Thay confirmou ELLEF).
 * Custo R$ 28, atacado R$ 60. 12 modelos, 5 un. por modelo (Thay: "5 de cada modelo"), cores misturadas.
 * Cores: preto, cinza, marrom, laranja, azul-marinho e areia (o tom marrom-acinzentado da caixa IP 14 e da foto "Linha 17").
 */
const ELLEF_MODELOS: [string, string][] = [
  ["iPhone 12", "12"], ["iPhone 13", "13"], ["iPhone 13 Pro Max", "13PM"], ["iPhone 14", "14"],
  ["iPhone 15 Pro Max", "15PM"], ["iPhone 16", "16"], ["iPhone 16 Pro Max", "16PM"], ["iPhone 17", "17"],
  ["iPhone 17 Pro", "17PRO"], ["iPhone 17 Pro Max", "17PM"], ["iPhone 18 Pro", "18PRO"], ["iPhone 18 Pro Max", "18PM"],
];

export async function caseCouroEllef(db: PrismaClient) {
  const slug = "case-premium-couro-ellef-iphone";
  if (await db.product.findUnique({ where: { slug } })) return;
  const skus = ELLEF_MODELOS.map(([, m]) => `ELF-${m}`);
  if (await db.variant.count({ where: { sku: { in: skus } } })) return;
  const cat = await db.category.findUnique({ where: { slug: "cases-iphone" } });
  const name = "Case Premium Couro ELLEF iPhone";
  const foto = (url: string, alt: string, sortOrder: number) => ({ url: `/produtos/${url}.webp`, alt, sortOrder, isMain: sortOrder === 0 });
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "ELLEF",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Case premium anti-impacto com acabamento em couro, anel magnético, proteção nas lentes da câmera e nos cantos. Cores: preto, cinza, marrom, laranja, azul-marinho e areia. Escreva as cores que prefere no campo de observações do pedido. A gente confirma no WhatsApp.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "ellef elef case capa capinha couro premium anti-impacto magnetica magsafe iphone preto cinza marrom laranja azul marinho areia", cat?.name, ...ELLEF_MODELOS.map((m) => m[0])].filter(Boolean).join(" ")),
        images: {
          create: [
            foto("case-couro-ellef-marrom-azul", "Cases ELLEF de couro marrom e azul-marinho", 0),
            foto("case-couro-ellef-areia-cinza", "Cases ELLEF de couro areia e cinza", 1),
            foto("case-couro-ellef-laranja", "Case ELLEF de couro laranja", 2),
            foto("case-couro-ellef-preto", "Case ELLEF de couro preta na caixa", 3),
            foto("case-couro-ellef-areia", "Case ELLEF de couro areia na caixa", 4),
            foto("case-couro-ellef-cinza", "Case ELLEF de couro cinza na caixa", 5),
          ],
        },
      },
    });
    for (const [model, m] of ELLEF_MODELOS) {
      const v = await tx.variant.create({ data: { productId: p.id, sku: `ELF-${m}`, model, costPrice: "28.00", wholesalePrice: "60.00", stock: 5, minQty: 1 } });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 5, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, skus.length, "modelos");
}

/** Cabo Hrebos 240W USB-C para USB-C, 20 Gbps (Thay, 19/12): custo R$ 25, atacado R$ 50, 5 un. */
export async function caboHrebos240w(db: PrismaClient) {
  const slug = "cabo-hrebos-240w-usb-c";
  const sku = "HRB-240W-CC";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku } })) return;
  const cat = await db.category.findUnique({ where: { slug: "cabos" } });
  const name = "Cabo Hrebos 240W USB-C para USB-C";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "Hrebos",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Cabo USB-C para USB-C da Hrebos, trançado, com pontas de metal. Carrega com até 240W e transfere dados em alta velocidade (20 Gbps).",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "hrebos cabo usb-c tipo c type-c 240w 20gbps dados alta velocidade trancado notebook macbook", cat?.name, sku].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/cabo-hrebos-240w-c-c.webp", alt: "Cabo Hrebos 240W USB-C para USB-C, 20 Gbps", sortOrder: 0, isMain: true }] },
      },
    });
    const v = await tx.variant.create({ data: { productId: p.id, sku, model: "USB-C para USB-C", costPrice: "25.00", wholesalePrice: "50.00", stock: 5, minQty: 1 } });
    await tx.stockMovement.create({ data: { variantId: v.id, delta: 5, reason: "INITIAL" } });
  });
  console.log("Produto cadastrado:", name);
}

/** Case IP Clear magnética, anti-amarelamento (Thay, 19/12): custo R$ 15, atacado R$ 32, 5 un. por modelo. */
const IPCLEAR: [string, string][] = [["iPhone 16 Pro", "IPC-16PRO"], ["iPhone 16 Pro Max", "IPC-16PM"], ["iPhone 17 Pro Max", "IPC-17PM"]];

export async function caseIpClear(db: PrismaClient) {
  const slug = "case-ip-clear-magnetica";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku: { in: IPCLEAR.map((c) => c[1]) } } })) return;
  const cat = await db.category.findUnique({ where: { slug: "cases-iphone" } });
  const name = "Case IP Clear Magnética iPhone";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "IP Clear",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Case transparente com ímãs (anel magnético), proteção nas bordas e na câmera. Segundo o fabricante, é anti-amarelamento (não amarela com o tempo).",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "ip clear case capa capinha transparente magnetica magsafe ima anti amarelamento nao amarela iphone", cat?.name, ...IPCLEAR.flat()].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/case-ip-clear.webp", alt: "Case IP Clear transparente com anel magnético e a caixa", sortOrder: 0, isMain: true }] },
      },
    });
    for (const [model, sku] of IPCLEAR) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: "15.00", wholesalePrice: "32.00", stock: 5, minQty: 1 } });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 5, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, IPCLEAR.length, "modelos");
}

/** Kit carregador de saquinho tipo C (Thay, 19/12): fonte + cabo USB-C, custo R$ 8,50, atacado R$ 18, 9 un. */
const GOLD_MARCA = "A Gold";
export async function kitCarregadorGold(db: PrismaClient) {
  const slug = "kit-carregador-gold-tipo-c";
  const sku = "GLD-KIT-C";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku } })) return;
  const cat = await db.category.findUnique({ where: { slug: "fontes-e-carregadores" } });
  const name = `Kit Carregador ${GOLD_MARCA} Tipo C`;
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: GOLD_MARCA,
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Kit carregador na embalagem de saquinho: fonte de tomada e cabo USB-C.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "gold a gold x gold kit carregador fonte cabo tipo c usb-c type-c saquinho android", cat?.name, sku].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/carregador-gold-tipo-c.webp", alt: `Kit carregador ${GOLD_MARCA} tipo C na embalagem`, sortOrder: 0, isMain: true }] },
      },
    });
    const v = await tx.variant.create({ data: { productId: p.id, sku, model: "Fonte + cabo USB-C", costPrice: "8.50", wholesalePrice: "18.00", stock: 9, minQty: 1 } });
    await tx.stockMovement.create({ data: { variantId: v.id, delta: 9, reason: "INITIAL" } });
  });
  console.log("Produto cadastrado:", name);
}

/** Kit carregador de saquinho H'Maston (Thay, 19/12): fonte + cabo, tipo C e Lightning, 10 un. cada, custo R$ 8,50, atacado R$ 18. Sem foto ainda. */
const HMA_KIT: [string, string][] = [["Fonte + cabo USB-C", "HMA-KIT-C"], ["Fonte + cabo Lightning", "HMA-KIT-L"]];
export async function kitCarregadorHmaston(db: PrismaClient) {
  const slug = "kit-carregador-hmaston-saquinho";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku: { in: HMA_KIT.map((c) => c[1]) } } })) return;
  const cat = await db.category.findUnique({ where: { slug: "fontes-e-carregadores" } });
  const name = "Kit Carregador H'Maston (saquinho)";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "H'Maston",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Kit carregador H'Maston na embalagem de saquinho: fonte de tomada e cabo. Escolha na lista o cabo: USB-C (Android e iPhone 15 em diante) ou Lightning (iPhone até o 14).",
        status: "ACTIVE",
        isNew: true,
        showcase: false,
        searchText: normalize([name, "hmaston h maston kit carregador fonte cabo tipo c usb-c type-c lightning iphone saquinho", cat?.name, ...HMA_KIT.flat()].filter(Boolean).join(" ")),
      },
    });
    for (const [model, sku] of HMA_KIT) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: "8.50", wholesalePrice: "18.00", stock: 10, minQty: 1 } });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 10, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name, HMA_KIT.length, "versões");
}

/** Fone com fio de saquinho, entrada P2 (Thay, 19/12): custo R$ 3,50, oferta R$ 7, 19 un. A foto é do α'GOLD FN-A74. */
const FONE_MARCA = "H'Maston";
export async function foneP2Saquinho(db: PrismaClient) {
  const slug = "fone-com-fio-p2-saquinho";
  const sku = "FONE-P2-SAQ";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku } })) return;
  const cat = await db.category.findUnique({ where: { slug: "fones-de-ouvido" } });
  const name = `Fone com Fio ${FONE_MARCA} P2`;
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: FONE_MARCA,
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Fone de ouvido com fio e microfone, entrada P2 (3,5 mm), na embalagem de saquinho. A foto é ilustrativa: a embalagem pode ser diferente.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "fone ouvido com fio p2 3,5mm microfone saquinho hmaston h maston gold agold fn-a74 android", cat?.name, sku].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/fone-p2-saquinho.webp", alt: "Fone com fio P2 na embalagem de saquinho (foto ilustrativa)", sortOrder: 0, isMain: true }] },
      },
    });
    const v = await tx.variant.create({ data: { productId: p.id, sku, model: "Entrada P2", costPrice: "3.50", wholesalePrice: "7.00", stock: 19, minQty: 1 } });
    await tx.stockMovement.create({ data: { variantId: v.id, delta: 19, reason: "INITIAL" } });
  });
  console.log("Produto cadastrado:", name);
}

/** Carregador universal para notebook (Thay, 19/12): 120W, 8 pontas + saída USB, custo R$ 40, atacado R$ 75, 2 un. Marca da foto: Uget. */
const NOTE_MARCA = "Uget";
export async function carregadorUniversalNotebook(db: PrismaClient) {
  const slug = "carregador-universal-notebook";
  const sku = "NOTE-UNIV-8P";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku } })) return;
  const cat = await db.category.findUnique({ where: { slug: "fontes-e-carregadores" } });
  const name = `Carregador Universal para Notebook ${NOTE_MARCA} 120W`;
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: NOTE_MARCA,
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Fonte universal para notebook de 120W, com 8 pontas diferentes e uma saída USB para carregar o celular ao mesmo tempo.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "carregador fonte universal notebook laptop 8 pontas plugs usb uget 120w", cat?.name, sku].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/carregador-universal-notebook.webp", alt: "Carregador universal para notebook com 8 pontas e saída USB", sortOrder: 0, isMain: true }] },
      },
    });
    const v = await tx.variant.create({ data: { productId: p.id, sku, model: "120W, 8 pontas + USB", costPrice: "40.00", wholesalePrice: "75.00", stock: 2, minQty: 1 } });
    await tx.stockMovement.create({ data: { variantId: v.id, delta: 2, reason: "INITIAL" } });
  });
  console.log("Produto cadastrado:", name);
}

/**
 * Frontais (telas) da "Lista de frontais" (Thay, 19/12): SEM preço de custo e SEM preço de venda (wholesalePrice 0 = "sob consulta").
 * 1 produto por marca e por aro (com/sem); Original/Incel vão no nome do modelo. SKU FRT-<ref da lista>.
 * Repetidos na lista foram somados (13C, 14C, 15C, Redmi 12, G14 e Note 13 Incel sem aro).
 * A32 Incel com aro: 01.13 (10) + 06.11 (5) somados.
 * Fora (pendência): 03.14 "NT12 4G Incel" (sem info de aro), 01.18/01.19/02.02 NT50 e NT60 (marca a confirmar), 02.05 a 02.08 (cortadas no print). As fotos são ilustrativas.
 */
type Frontal = [string, string, number]; // [modelo, ref, qtd]
const FRONTAIS: { marca: string; aro: "com" | "sem"; itens: Frontal[] }[] = [
  { marca: "Samsung", aro: "com", itens: [["Galaxy A21s", "0107", 5], ["Galaxy A13 4G", "0108", 5], ["Galaxy A04e", "0110", 5], ["Galaxy A30 Incel", "0112", 6], ["Galaxy A32 Incel", "0113", 15], ["Galaxy A31 Incel", "0114", 10], ["Galaxy A51 Incel", "0115", 5], ["Galaxy A22 Incel", "0116", 5], ["Galaxy A32 Original", "0203", 6], ["Galaxy A31 Original", "0204", 5], ["Galaxy S20 FE Original", "0209", 6], ["Galaxy A06 4G", "0310", 6]] },
  { marca: "Samsung", aro: "sem", itens: [["Galaxy A21s", "0106", 10], ["Galaxy A04s", "0109", 5], ["Galaxy A03s", "0111", 5], ["Galaxy A13 4G", "0210", 10], ["Galaxy A06 4G", "0311", 6], ["Galaxy A20s", "0410", 5]] },
  { marca: "Motorola", aro: "com", itens: [["Moto E7", "0102", 6], ["Moto E7 Power", "0103", 6], ["Moto G22", "0212", 6], ["Moto G05", "0301", 5], ["Moto G52 Incel", "0409", 10]] },
  { marca: "Motorola", aro: "sem", itens: [["Moto E7", "0101", 6], ["Moto E6s", "0105", 3], ["Moto G04", "0216", 5], ["Moto G35", "0217", 5], ["Moto G14", "0218", 16], ["Moto G05", "0219", 6], ["Moto G06", "0302", 6], ["Moto G52 Incel", "0408", 5], ["Moto G42 Incel", "0411", 5]] },
  { marca: "Xiaomi", aro: "com", itens: [["Redmi 9A", "0214", 10], ["Redmi 13C", "0305", 5], ["Redmi 13", "0309", 5], ["Redmi Note 12 4G Incel", "0315", 5], ["Redmi Note 13 Incel", "0318", 10], ["Redmi Note 13 Original", "0319", 4]] },
  { marca: "Xiaomi", aro: "sem", itens: [["Redmi 9A", "0213", 2], ["Redmi 10C", "0303", 6], ["Redmi 13C", "0304", 20], ["Redmi 14C", "0306", 20], ["Redmi 15C", "0307", 10], ["Redmi 12", "0308", 20], ["Redmi Note 11 4G", "0312", 10], ["Redmi Note 11 4G Original", "0313", 10], ["Redmi Note 12 4G Original", "0316", 6], ["Redmi Note 13 Incel", "0317", 20], ["Redmi Note 8", "0401", 10], ["Redmi Note 9S", "0402", 6], ["Redmi Note 8 Pro", "0403", 5], ["Redmi Note 13 Pro 4G Original", "0405", 4], ["Redmi Note 13 Pro 5G Original", "0406", 4], ["Poco X7 Pro Original", "0407", 4], ["Redmi A2", "0412", 10]] },
];

export async function frontaisSemPreco(db: PrismaClient) {
  const cat = await db.category.findUnique({ where: { slug: "telas-e-displays" } });
  for (const g of FRONTAIS) {
    const slug = `frontal-${g.marca.toLowerCase()}-${g.aro}-aro`;
    if (await db.product.findUnique({ where: { slug } })) continue;
    const skus = g.itens.map((i) => `FRT-${i[1]}`);
    if (await db.variant.count({ where: { sku: { in: skus } } })) continue;
    const name = `Frontal ${g.marca} ${g.aro === "com" ? "com aro" : "sem aro"}`;
    const fotos = g.aro === "com"
      ? ["/produtos/frontal-sem-e-com-aro-2.webp", "/produtos/frontal-sem-e-com-aro-1.webp"]
      : ["/produtos/frontal-sem-e-com-aro-1.webp", "/produtos/frontal-sem-e-com-aro-2.webp"];
    await db.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          name,
          slug,
          brand: g.marca,
          department: "PECAS",
          categoryId: cat?.id ?? null,
          description: `Frontal (tela completa: display + touch) ${g.aro === "com" ? "com aro (já vem montada na moldura)" : "sem aro (só a tela, sem a moldura)"}. Escolha o modelo abaixo; Original e Incel estão indicados no nome. Preço sob consulta no WhatsApp de peças. Fotos ilustrativas: na foto, a peça da esquerda é sem aro e a da direita é com aro.`,
          status: "ACTIVE",
          isNew: true,
          showcase: false,
          searchText: normalize([name, "frontal tela display touch lcd", g.aro === "com" ? "com aro moldura" : "sem aro", g.marca, ...g.itens.map((i) => i[0]), cat?.name, ...skus].filter(Boolean).join(" ")),
          images: { create: fotos.map((url, i) => ({ url, alt: "Frontal sem aro (esquerda) e com aro (direita), foto ilustrativa", sortOrder: i, isMain: i === 0 })) },
        },
      });
      for (const [model, ref, qtd] of g.itens) {
        const v = await tx.variant.create({ data: { productId: p.id, sku: `FRT-${ref}`, model, wholesalePrice: "0", stock: qtd, minQty: 1 } });
        await tx.stockMovement.create({ data: { variantId: v.id, delta: qtd, reason: "INITIAL" } });
      }
    });
    console.log(`Produto cadastrado: ${name} (${g.itens.length} modelos, ${g.itens.reduce((a, i) => a + i[2], 0)} un.)`);
  }
}

/** Frontal Galaxy S22 Original com aro (Thay, 19/12): custo R$ 600, atacado R$ 1.014, 3 un., 3 fotos dela. */
export async function frontalS22Original(db: PrismaClient) {
  const slug = "frontal-samsung-galaxy-s22-original";
  const sku = "FRT-S22-ORIG";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku } })) return;
  const cat = await db.category.findUnique({ where: { slug: "telas-e-displays" } });
  const name = "Frontal Samsung Galaxy S22 Original com aro";
  const fotos = ["frontal-s22-original-1", "frontal-s22-original-2", "frontal-s22-original-3"];
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "Samsung",
        department: "PECAS",
        categoryId: cat?.id ?? null,
        description: "Frontal original Samsung do Galaxy S22 (tela completa: display + touch), já montada no aro.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "frontal tela display touch original com aro moldura galaxy s22 samsung", cat?.name, sku].filter(Boolean).join(" ")),
        images: { create: fotos.map((f, i) => ({ url: `/produtos/${f}.webp`, alt: "Frontal Samsung Galaxy S22 Original com aro", sortOrder: i, isMain: i === 0 })) },
      },
    });
    const v = await tx.variant.create({ data: { productId: p.id, sku, model: "Galaxy S22 Original", costPrice: "600.00", wholesalePrice: "1014.00", stock: 3, minQty: 1 } });
    await tx.stockMovement.create({ data: { variantId: v.id, delta: 3, reason: "INITIAL" } });
  });
  console.log("Produto cadastrado:", name);
}

/**
 * Carcaças e tampas traseiras iPhone XR ao 16 (prompt da Thay, 19/12). SEM preço (wholesalePrice 0 = "sob consulta"),
 * custo vazio, estoque ZERO (fica "Esgotado", não dá para comprar). 24 modelos x 3 tipos = 72 produtos, 354 cores.
 * Fotos: 10 de referência enviadas pela Thay, cada uma em UM modelo só (o prompt proíbe repetir foto entre modelos).
 * O resto fica com imagem pendente. Status inicial CARC_STATUS (HIDDEN até ter preço/estoque, salvo decisão dela).
 * Fornecedor, garantia, localização e estoque mínimo: o sistema não tem esses campos; ficam pendentes.
 */
const CARC_STATUS: "ACTIVE" | "HIDDEN" = "HIDDEN";
const CARC_CORES_NOVAS: [string, string, string][] = [
  ["Azul", "#5B8FC7", "Azuis"], ["Verde", "#A9D3B8", "Verdes"], ["Amarelo", "#F7DD6E", "Amarelos"], ["Rosa", "#F5D7D8", "Rosas"],
  ["Cinza-espacial", "#535150", "Neutros"], ["Prateado", "#E3E4E1", "Neutros"], ["Dourado", "#F3DCC6", "Nude e terrosos"],
  ["Verde-meia-noite", "#4E5851", "Verdes"], ["Azul-pacífico", "#2E4A5E", "Azuis"], ["Meia-noite", "#232A31", "Neutros"],
  ["Estelar", "#F0E8DD", "Neutros"], ["Azul-Sierra", "#9BB5CE", "Azuis"], ["Verde-alpino", "#576856", "Verdes"],
  ["Preto-espacial", "#403E3D", "Neutros"], ["Roxo-profundo", "#594F63", "Lilases e roxos"],
  ["Titânio Preto", "#3C3C3D", "Neutros"], ["Titânio Branco", "#F2F1ED", "Neutros"], ["Titânio Azul", "#3F4A58", "Azuis"],
  ["Titânio Natural", "#BFBAB0", "Nude e terrosos"], ["Titânio-deserto", "#C4AB98", "Nude e terrosos"],
  ["Verde-acinzentado", "#B0D4D2", "Verdes"], ["Ultramarino", "#9AADF6", "Azuis"],
];
const C_XR = ["Preto", "Branco", "Azul", "Amarelo", "Coral", "Vermelho"];
const C_11 = ["Preto", "Branco", "Verde", "Amarelo", "Roxo", "Vermelho"];
const C_11P = ["Cinza-espacial", "Prateado", "Dourado", "Verde-meia-noite"];
const C_12 = ["Preto", "Branco", "Azul", "Verde", "Roxo", "Vermelho"];
const C_12P = ["Grafite", "Prateado", "Dourado", "Azul-pacífico"];
const C_13 = ["Meia-noite", "Estelar", "Azul", "Rosa", "Verde", "Vermelho"];
const C_13P = ["Grafite", "Prateado", "Dourado", "Azul-Sierra", "Verde-alpino"];
const C_14 = ["Meia-noite", "Estelar", "Azul", "Roxo", "Amarelo", "Vermelho"];
const C_14P = ["Preto-espacial", "Prateado", "Dourado", "Roxo-profundo"];
const C_15 = ["Preto", "Azul", "Verde", "Amarelo", "Rosa"];
const C_15P = ["Titânio Preto", "Titânio Branco", "Titânio Azul", "Titânio Natural"];
const C_16 = ["Preto", "Branco", "Rosa", "Verde-acinzentado", "Ultramarino"];
const C_16P = ["Titânio Preto", "Titânio Branco", "Titânio Natural", "Titânio-deserto"];
// [modelo, código do SKU, geração, cores]
const CARC_MODELOS: [string, string, string, string[]][] = [
  ["iPhone XR", "XR", "XR", C_XR],
  ["iPhone 11", "11", "11", C_11], ["iPhone 11 Pro", "11P", "11", C_11P], ["iPhone 11 Pro Max", "11PM", "11", C_11P],
  ["iPhone 12 Mini", "12MINI", "12", C_12], ["iPhone 12", "12", "12", C_12], ["iPhone 12 Pro", "12P", "12", C_12P], ["iPhone 12 Pro Max", "12PM", "12", C_12P],
  ["iPhone 13 Mini", "13MINI", "13", C_13], ["iPhone 13", "13", "13", C_13], ["iPhone 13 Pro", "13P", "13", C_13P], ["iPhone 13 Pro Max", "13PM", "13", C_13P],
  ["iPhone 14", "14", "14", C_14], ["iPhone 14 Plus", "14PLUS", "14", C_14], ["iPhone 14 Pro", "14P", "14", C_14P], ["iPhone 14 Pro Max", "14PM", "14", C_14P],
  ["iPhone 15", "15", "15", C_15], ["iPhone 15 Plus", "15PLUS", "15", C_15], ["iPhone 15 Pro", "15P", "15", C_15P], ["iPhone 15 Pro Max", "15PM", "15", C_15P],
  ["iPhone 16", "16", "16", C_16], ["iPhone 16 Plus", "16PLUS", "16", C_16], ["iPhone 16 Pro", "16P", "16", C_16P], ["iPhone 16 Pro Max", "16PM", "16", C_16P],
];
// [tipo, slug da categoria, nome da categoria, prefixo do SKU, slug do produto]
const CARC_TIPOS: [string, string, string, string, string][] = [
  ["Carcaça", "carcacas", "Carcaças", "CAR", "carcaca"],
  ["Tampa traseira com lente", "tampas-traseiras-com-lente", "Tampas traseiras com lente", "TCL", "tampa-traseira-com-lente"],
  ["Tampa traseira sem lente", "tampas-traseiras-sem-lente", "Tampas traseiras sem lente", "TSL", "tampa-traseira-sem-lente"],
];
// foto de referência da Thay -> [tipo, modelo]
const CARC_FOTOS: Record<string, string> = {
  "Tampa traseira com lente|iPhone 11": "tampa-com-lente-iphone-11",
  "Tampa traseira com lente|iPhone 14": "tampa-com-lente-iphone-14",
  "Tampa traseira com lente|iPhone 15": "tampa-com-lente-iphone-15",
  "Tampa traseira com lente|iPhone 16": "tampa-com-lente-iphone-16",
  "Tampa traseira com lente|iPhone 16 Pro": "tampa-com-lente-iphone-16-pro",
  "Tampa traseira sem lente|iPhone 11": "tampa-sem-lente-iphone-11",
  "Carcaça|iPhone 11": "carcaca-iphone-11",
  "Carcaça|iPhone 11 Pro": "carcaca-iphone-11-pro",
  "Carcaça|iPhone 13": "carcaca-iphone-13",
  "Carcaça|iPhone 14 Pro": "carcaca-iphone-14-pro",
};
const skuCor = (c: string) => normalize(c).replace(/[^a-z0-9]/g, "").toUpperCase();

export async function carcacasTampasIphone(db: PrismaClient) {
  await db.color.createMany({ data: CARC_CORES_NOVAS.map(([name, hex, family], i) => ({ name, hex, family, sortOrder: 200 + i })), skipDuplicates: true });
  const pai = await db.category.findUnique({ where: { slug: "carcacas-e-tampas-traseiras" } });
  let criados = 0, variacoes = 0;
  for (const [tipo, catSlug, catNome, pref, pslug] of CARC_TIPOS) {
    const cat = await db.category.upsert({
      where: { slug: catSlug },
      update: {},
      create: { slug: catSlug, name: catNome, department: "PECAS", parentId: pai?.id ?? null, sortOrder: CARC_TIPOS.findIndex((t) => t[1] === catSlug) },
    });
    for (const [modelo, cod, geracao, cores] of CARC_MODELOS) {
      const slug = `${pslug}-${normalize(modelo).replace(/\s+/g, "-")}`;
      if (await db.product.findUnique({ where: { slug } })) continue;
      const skus = cores.map((c) => `${pref}-${cod}-${skuCor(c)}`);
      if (await db.variant.count({ where: { sku: { in: skus } } })) { console.log("SKU já existe, pulei:", slug); continue; }
      const name = `${tipo} ${modelo}`;
      const foto = CARC_FOTOS[`${tipo}|${modelo}`];
      await db.$transaction(async (tx) => {
        const p = await tx.product.create({
          data: {
            name,
            slug,
            brand: "Apple",
            department: "PECAS",
            categoryId: cat.id,
            description: `${tipo} para ${modelo} (linha ${geracao}). Escolha a cor abaixo. Preço e disponibilidade sob consulta no WhatsApp de peças.${foto ? " Foto ilustrativa: mostra a peça, mas pode não ser da cor escolhida." : ""}`,
            status: CARC_STATUS,
            isNew: true,
            showcase: false,
            searchText: normalize([name, `iphone ${geracao} linha ${geracao} ${tipo} carcaca tampa traseira vidro traseiro lente camera`, catNome, ...cores, ...skus].join(" ")),
            images: foto ? { create: [{ url: `/produtos/${foto}.webp`, alt: `${name}, foto ilustrativa`, sortOrder: 0, isMain: true }] } : undefined,
          },
        });
        for (let i = 0; i < cores.length; i++) {
          await tx.variant.create({ data: { productId: p.id, sku: skus[i], model: modelo, color: cores[i], wholesalePrice: "0", stock: 0, minQty: 1 } });
        }
      });
      criados++; variacoes += cores.length;
    }
  }
  if (criados) console.log(`Carcaças e tampas: ${criados} produtos, ${variacoes} variações`);
}

/** Fonte Eskilo Urban 20W USB-C (Thay, 19/12): homologada Anatel, garantia de 2 anos, custo R$ 36, atacado R$ 74, 10 un., foto dela. */
export async function fonteEskiloUrban(db: PrismaClient) {
  const slug = "fonte-eskilo-urban-20w-usb-c";
  const sku = "ESK-URBAN-20W";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku } })) return;
  const cat = await db.category.findUnique({ where: { slug: "fontes-e-carregadores" } });
  const name = "Fonte Eskilo Urban 20W USB-C";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "Eskilo",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Fonte Eskilo Urban de 20W com saída USB-C (carregamento turbo). Homologada pela Anatel. Garantia de 2 anos.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "eskilo urban fonte carregador tomada 20w usb-c tipo c turbo anatel iphone", cat?.name, sku].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/fonte-eskilo-urban-20w.webp", alt: "Fonte Eskilo Urban 20W USB-C com a caixa", sortOrder: 0, isMain: true }] },
      },
    });
    const v = await tx.variant.create({ data: { productId: p.id, sku, model: "20W USB-C", costPrice: "36.00", wholesalePrice: "74.00", stock: 10, minQty: 1 } });
    await tx.stockMovement.create({ data: { variantId: v.id, delta: 10, reason: "INITIAL" } });
  });
  console.log("Produto cadastrado:", name);
}

/** Cabo Eskilo Power Flow 1 m (Thay, 19/12): USB-C/USB-C e USB-C/Lightning, 10 un. cada, custo R$ 15,60, atacado R$ 32, garantia 1 ano, Anatel. */
const POWERFLOW: [string, string][] = [["USB-C para USB-C", "ESK-PF-CC"], ["USB-C para Lightning", "ESK-PF-CL"]];

export async function caboEskiloPowerFlow(db: PrismaClient) {
  const slug = "cabo-eskilo-power-flow";
  if (await db.product.findUnique({ where: { slug } })) return;
  if (await db.variant.count({ where: { sku: { in: POWERFLOW.map((c) => c[1]) } } })) return;
  const cat = await db.category.findUnique({ where: { slug: "cabos" } });
  const name = "Cabo Eskilo Power Flow 1 m";
  await db.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        name,
        slug,
        brand: "Eskilo",
        department: "ACESSORIOS",
        categoryId: cat?.id ?? null,
        description: "Cabo Eskilo Power Flow trançado, 1 metro. Duas versões: USB-C para USB-C e USB-C para Lightning. Homologado pela Anatel. Garantia de 1 ano.",
        status: "ACTIVE",
        isNew: true,
        showcase: true,
        searchText: normalize([name, "eskilo power flow cabo usb-c tipo c type-c lightning iphone trancado anatel 1 metro", cat?.name, ...POWERFLOW.flat()].filter(Boolean).join(" ")),
        images: { create: [{ url: "/produtos/cabo-eskilo-power-flow.webp", alt: "Cabos Eskilo Power Flow nas caixas", sortOrder: 0, isMain: true }] },
      },
    });
    for (const [model, sku] of POWERFLOW) {
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: "15.60", wholesalePrice: "32.00", stock: 10, minQty: 1 } });
      await tx.stockMovement.create({ data: { variantId: v.id, delta: 10, reason: "INITIAL" } });
    }
  });
  console.log("Produto cadastrado:", name);
}

/**
 * Case Metal Indução (Thay, 19/12): transparente com moldura de metal na câmera (vira suporte), anel magnético,
 * acompanha película de câmera. Custo R$ 14,99, atacado R$ 34,99. 1 produto por marca. Cores (preto, azul, marrom) sem divisão.
 * Fora (pendência): "A014" (2 un.) e "Note 50" (2 un.), modelo/marca a confirmar.
 */
const METAL: { marca: string; cat: string; itens: [string, string, number][] }[] = [
  { marca: "Apple", cat: "cases-iphone", itens: [["iPhone 13", "MET-IP13", 10], ["iPhone 14", "MET-IP14", 10]] },
  { marca: "Samsung", cat: "cases-samsung", itens: [["Galaxy A07", "MET-A07", 1], ["Galaxy A15", "MET-A15", 1], ["Galaxy A16", "MET-A16", 3], ["Galaxy A17", "MET-A17", 1], ["Galaxy A37", "MET-A37", 3]] },
  { marca: "Xiaomi", cat: "cases-outras-marcas", itens: [["Redmi Note 15", "MET-RN15", 3]] },
  { marca: "Realme", cat: "cases-outras-marcas", itens: [["Realme C61", "MET-C61", 4]] },
];

export async function caseMetalInducao(db: PrismaClient) {
  for (const g of METAL) {
    const slug = `case-metal-inducao-${g.marca.toLowerCase()}`;
    if (await db.product.findUnique({ where: { slug } })) continue;
    if (await db.variant.count({ where: { sku: { in: g.itens.map((i) => i[1]) } } })) continue;
    const cat = await db.category.findUnique({ where: { slug: g.cat } });
    const name = `Case Metal Indução ${g.marca === "Apple" ? "iPhone" : g.marca}`;
    await db.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          name,
          slug,
          brand: g.marca,
          department: "ACESSORIOS",
          categoryId: cat?.id ?? null,
          description: "Case transparente com borda colorida, anel magnético (indução) e moldura de metal na câmera que vira suporte. Acompanha película para a câmera. Cores: preto, azul e marrom (informe a cor nas observações do pedido).",
          status: "ACTIVE",
          isNew: true,
          showcase: true,
          searchText: normalize([name, "case capa metal inducao magnetica magsafe transparente suporte pelicula camera", g.marca, cat?.name, ...g.itens.flatMap((i) => [i[0], i[1]])].filter(Boolean).join(" ")),
          images: { create: ["case-metal-inducao-1", "case-metal-inducao-cores", "case-metal-inducao-lado"].map((f, i) => ({ url: `/produtos/${f}.webp`, alt: "Case Metal Indução transparente com suporte de câmera", sortOrder: i, isMain: i === 0 })) },
        },
      });
      for (const [model, sku, qtd] of g.itens) {
        const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: "14.99", wholesalePrice: "34.99", stock: qtd, minQty: 1 } });
        await tx.stockMovement.create({ data: { variantId: v.id, delta: qtd, reason: "INITIAL" } });
      }
    });
    console.log(`Produto cadastrado: ${name} (${g.itens.length} modelos)`);
  }
}
