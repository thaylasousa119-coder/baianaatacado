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
      const v = await tx.variant.create({ data: { productId: p.id, sku, model, costPrice: cost, wholesalePrice: "5.00", stock, minQty: Math.max(1, Math.min(4, stock)) } });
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
    slug: "pelicula-ceramica-privacidade", name: "Película Cerâmica 9D Privacidade", brand: "Huang", price: "9.99",
    description: "Película de cerâmica 9D fosca com privacidade: quem está do lado não vê a tela. Flexível, não estilhaça, borda preta. Escolha o modelo na lista.",
    image: "/produtos/pelicula-ceramica-privacidade.webp", alt: "Película cerâmica 9D Huang Privacidade", extra: "privacidade fosca antiespiao anti espiao", rows: CERAMICA_PRIVACIDADE,
  });
  await peliculaCeramica(db, {
    slug: "pelicula-ceramica-9d", name: "Película Cerâmica 9D", brand: "Huang", price: "9.99",
    description: "Película de cerâmica 9D com borda preta. Flexível, não estilhaça. Foto ilustrativa: escolha o modelo na lista.",
    image: "/produtos/pelicula-ceramica-9d.webp", alt: "Películas cerâmica 9D Huang (foto ilustrativa)", extra: "", rows: CERAMICA_9D,
  });
}
