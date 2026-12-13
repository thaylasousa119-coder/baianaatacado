"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma, type Department, type ProductStatus } from "@prisma/client";
import { z } from "zod";
import { audit } from "./audit";
import { clientIp, requireStaff } from "./auth";
import { refreshSearchText } from "./catalog";
import { db } from "./db";
import { parseMoney } from "./money";
import { notifyAdmins } from "./notify";
import { slugify } from "./text";
import { saveUpload, UploadError } from "./uploads";

const variantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(1, "Toda variação precisa de SKU.").max(60),
  barcode: z.string().trim().max(60).optional().default(""),
  model: z.string().trim().max(80).optional().default(""),
  color: z.string().trim().max(60).optional().default(""),
  wholesalePrice: z.string().optional().default(""),
  promoPrice: z.string().optional().default(""),
  promoUntil: z.string().optional().default(""),
  costPrice: z.string().optional().default(""),
  minQty: z.coerce.number().int().min(1).max(100000).default(1),
  stock: z.coerce.number().int().min(0, "Estoque não pode ser negativo.").max(10_000_000),
  minStock: z.coerce.number().int().min(0).max(10_000_000).default(0),
  active: z.boolean().default(true),
  tiers: z.string().optional().default(""), // "10:17,90; 50:16,50"
});

function parseTiers(s: string): { minQty: number; price: Prisma.Decimal }[] | null {
  if (!s.trim()) return [];
  const out: { minQty: number; price: Prisma.Decimal }[] = [];
  for (const part of s.split(";").map((p) => p.trim()).filter(Boolean)) {
    const [q, p] = part.split(":");
    const minQty = Number(q);
    const price = parseMoney(p);
    if (!Number.isInteger(minQty) || minQty < 2 || !price) return null;
    out.push({ minQty, price });
  }
  return out;
}

const back = (path: string, m: string) => redirect(`${path}${path.includes("?") ? "&" : "?"}erro=${encodeURIComponent(m)}`);

export async function saveProductAction(fd: FormData) {
  const me = await requireStaff("products.edit");
  const canPrice = me.perms.has("products.prices");
  const canCost = me.perms.has("products.cost");
  const id = String(fd.get("id") ?? "") || null;
  const formPath = id ? `/painel/produtos/${id}` : "/painel/produtos/novo";
  if (!id && !canPrice) back(formPath, "Criar produto exige permissão de preços.");

  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const name = g("name");
  if (name.length < 2) back(formPath, "Informe o nome do produto.");
  const department = g("department") as Department;
  if (!["ACESSORIOS", "PECAS"].includes(department)) back(formPath, "Departamento inválido.");
  const status = (["DRAFT", "ACTIVE", "HIDDEN"].includes(g("status")) ? g("status") : "DRAFT") as ProductStatus;

  let variantsRaw: unknown;
  try { variantsRaw = JSON.parse(g("variants") || "[]"); } catch { back(formPath, "Variações inválidas."); }
  const parsed = z.array(variantSchema).min(1, "Cadastre pelo menos uma variação (SKU).").safeParse(variantsRaw);
  if (!parsed.success) back(formPath, parsed.error.issues[0]?.message ?? "Variações inválidas.");
  const variants = parsed.data!;
  const skus = variants.map((v) => v.sku.toUpperCase());
  if (new Set(skus).size !== skus.length) back(formPath, "Há SKUs repetidos neste produto.");

  const existing = id ? await db.product.findUnique({ where: { id }, include: { variants: { include: { priceTiers: true } } } }) : null;
  if (id && !existing) redirect("/painel/produtos");
  const clash = await db.variant.findFirst({ where: { sku: { in: skus, mode: "insensitive" }, ...(id ? { productId: { not: id } } : {}) }, select: { sku: true } });
  if (clash) back(formPath, `O SKU ${clash.sku} já existe em outro produto.`);

  // Validação de preço: produto ativo não pode ser publicado com preço inválido.
  const prepared = [] as { v: (typeof variants)[number]; wholesale: Prisma.Decimal | null; promo: Prisma.Decimal | null; cost: Prisma.Decimal | null; tiers: { minQty: number; price: Prisma.Decimal }[] }[];
  for (const v of variants) {
    const old = existing?.variants.find((x) => x.id === v.id);
    const wholesale = canPrice ? parseMoney(v.wholesalePrice) : old?.wholesalePrice ?? null;
    if (!wholesale || wholesale.lte(0)) back(formPath, `Preço de atacado inválido no SKU ${v.sku}.`);
    const promo = canPrice ? (v.promoPrice ? parseMoney(v.promoPrice) : null) : old?.promoPrice ?? null;
    if (canPrice && v.promoPrice && !promo) back(formPath, `Preço promocional inválido no SKU ${v.sku}.`);
    if (promo && wholesale && promo.gte(wholesale)) back(formPath, `A promoção do SKU ${v.sku} precisa ser menor que o preço de atacado.`);
    const cost = canCost ? (v.costPrice ? parseMoney(v.costPrice) : null) : old?.costPrice ?? null;
    const tiers = canPrice ? parseTiers(v.tiers) : old?.priceTiers.map((t) => ({ minQty: t.minQty, price: t.price })) ?? [];
    if (tiers === null) back(formPath, `Faixas de preço inválidas no SKU ${v.sku}. Use o formato 10:17,90; 50:16,50`);
    prepared.push({ v, wholesale, promo, cost, tiers: tiers! });
  }

  const baseData = {
    name,
    department,
    status,
    brand: g("brand") || null,
    categoryId: g("categoryId") || null,
    description: g("description") || null,
    specs: g("specs") || null,
    warranty: g("warranty") || null,
    compatibility: g("compatibility").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 60),
    featured: fd.get("featured") === "on",
    isNew: fd.get("isNew") === "on",
    showcase: fd.get("showcase") === "on",
  };

  const priceChanges: unknown[] = [];
  const productId = await db.$transaction(async (tx) => {
    let pid = id;
    if (!pid) {
      let slug = slugify(name);
      if (await tx.product.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
      pid = (await tx.product.create({ data: { ...baseData, slug } })).id;
    } else {
      await tx.product.update({ where: { id: pid }, data: baseData });
    }
    const keepIds = prepared.map((p) => p.v.id).filter(Boolean) as string[];
    // Variações removidas do formulário: desativa (não apaga, para preservar histórico de pedidos).
    await tx.variant.updateMany({ where: { productId: pid, id: { notIn: keepIds } }, data: { active: false } });
    for (const p of prepared) {
      const old = existing?.variants.find((x) => x.id === p.v.id);
      const data = {
        sku: p.v.sku.toUpperCase(), barcode: p.v.barcode || null, model: p.v.model || null, color: p.v.color || null,
        wholesalePrice: p.wholesale!, promoPrice: p.promo, promoUntil: p.v.promoUntil ? new Date(`${p.v.promoUntil}T23:59:59-03:00`) : canPrice ? null : old?.promoUntil ?? null,
        costPrice: p.cost, minQty: p.v.minQty, minStock: p.v.minStock, active: p.v.active,
      };
      let vid: string;
      if (old) {
        await tx.variant.update({ where: { id: old.id }, data });
        vid = old.id;
        const delta = p.v.stock - old.stock;
        if (delta !== 0) {
          // Ajuste relativo: não sobrescreve reservas feitas por pedidos durante a edição.
          await tx.variant.update({ where: { id: old.id }, data: { stock: { increment: delta } } });
          await tx.stockMovement.create({ data: { variantId: old.id, delta, reason: "MANUAL_ADJUST", staffId: me.id } });
        }
        if (!old.wholesalePrice.equals(p.wholesale!) || String(old.promoPrice ?? "") !== String(p.promo ?? "")) {
          priceChanges.push({ sku: data.sku, before: { atacado: old.wholesalePrice.toString(), promo: old.promoPrice?.toString() ?? null }, after: { atacado: p.wholesale!.toString(), promo: p.promo?.toString() ?? null } });
        }
      } else {
        vid = (await tx.variant.create({ data: { ...data, productId: pid, stock: p.v.stock } })).id;
        if (p.v.stock) await tx.stockMovement.create({ data: { variantId: vid, delta: p.v.stock, reason: "INITIAL", staffId: me.id } });
      }
      if (canPrice) {
        await tx.priceTier.deleteMany({ where: { variantId: vid } });
        if (p.tiers.length) await tx.priceTier.createMany({ data: p.tiers.map((t) => ({ variantId: vid, minQty: t.minQty, price: t.price })) });
      }
    }
    return pid;
  });

  await refreshSearchText(productId);
  const ip = await clientIp();
  await audit({ type: "staff", id: me.id, name: me.name }, id ? "product.update" : "product.create", { entity: "Product", entityId: productId, after: { name, status, variants: prepared.length }, ip });
  if (priceChanges.length) {
    await audit({ type: "staff", id: me.id, name: me.name }, "product.price_change", { entity: "Product", entityId: productId, after: priceChanges, ip });
    await notifyAdmins("price.change", "Alteração de preço", `${me.name} alterou preço de ${priceChanges.length} SKU(s) em "${name}".`, `/painel/produtos/${productId}`);
  }
  revalidatePath("/catalogo");
  redirect(`/painel/produtos/${productId}?ok=${encodeURIComponent("Produto salvo.")}`);
}

export async function duplicateProductAction(fd: FormData) {
  const me = await requireStaff("products.edit");
  if (!me.perms.has("products.prices")) redirect(`/painel/produtos/${fd.get("id")}?erro=${encodeURIComponent("Duplicar exige permissão de preços.")}`);
  const src = await db.product.findUniqueOrThrow({ where: { id: String(fd.get("id")) }, include: { variants: { where: { active: true }, include: { priceTiers: true } }, images: true } });
  const suffix = Date.now().toString(36).toUpperCase().slice(-4);
  const copy = await db.product.create({
    data: {
      name: `${src.name} (cópia)`, slug: `${src.slug}-copia-${suffix.toLowerCase()}`, description: src.description, brand: src.brand, department: src.department, categoryId: src.categoryId,
      compatibility: src.compatibility, specs: src.specs, warranty: src.warranty, status: "DRAFT",
      images: { create: src.images.map((i) => ({ url: i.url, alt: i.alt, sortOrder: i.sortOrder, isMain: i.isMain })) },
      variants: { create: src.variants.map((v) => ({ sku: `${v.sku}-${suffix}`, model: v.model, color: v.color, wholesalePrice: v.wholesalePrice, promoPrice: v.promoPrice, promoUntil: v.promoUntil, costPrice: v.costPrice, minQty: v.minQty, minStock: v.minStock, stock: 0, priceTiers: { create: v.priceTiers.map((t) => ({ minQty: t.minQty, price: t.price })) } })) },
    },
  });
  await refreshSearchText(copy.id);
  await audit({ type: "staff", id: me.id, name: me.name }, "product.duplicate", { entity: "Product", entityId: copy.id, after: { from: src.id }, ip: await clientIp() });
  redirect(`/painel/produtos/${copy.id}?ok=${encodeURIComponent("Cópia criada como rascunho, com estoque zerado. Ajuste os SKUs e publique.")}`);
}

export async function uploadProductImagesAction(fd: FormData) {
  const me = await requireStaff("products.edit");
  const id = String(fd.get("id"));
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 40);
  const color = String(fd.get("color") ?? "").trim().slice(0, 40) || null;
  if (!files.length) redirect(`/painel/produtos/${id}?erro=${encodeURIComponent("Selecione ao menos uma foto.")}`);
  const count = await db.productImage.count({ where: { productId: id } });
  const errors: string[] = [];
  let i = 0;
  for (const f of files) {
    try {
      const up = await saveUpload(f, { uploadedById: me.id });
      if (await db.productImage.findFirst({ where: { productId: id, url: up.url } })) { errors.push(`${f.name}: já está neste produto`); continue; }
      await db.productImage.create({ data: { productId: id, url: up.url, color, sortOrder: count + i, isMain: count + i === 0 } });
      i++;
    } catch (e) {
      errors.push(`${f.name}: ${e instanceof UploadError ? e.message : "falha no envio"}`);
    }
  }
  await audit({ type: "staff", id: me.id, name: me.name }, "product.images_upload", { entity: "Product", entityId: id, after: { added: i } });
  revalidatePath("/catalogo");
  redirect(`/painel/produtos/${id}?${errors.length ? `erro=${encodeURIComponent(`${i} foto(s) enviadas. ${errors.join("; ")}`)}` : `ok=${encodeURIComponent(`${i} foto(s) enviadas.`)}`}#fotos`);
}

export async function productImageAction(fd: FormData) {
  const me = await requireStaff("products.edit");
  const id = String(fd.get("id"));
  const imageId = String(fd.get("imageId"));
  const op = String(fd.get("op"));
  const img = await db.productImage.findFirst({ where: { id: imageId, productId: id } });
  if (!img) redirect(`/painel/produtos/${id}`);
  if (op === "main") {
    await db.$transaction([db.productImage.updateMany({ where: { productId: id }, data: { isMain: false } }), db.productImage.update({ where: { id: imageId }, data: { isMain: true } })]);
  } else if (op === "delete") {
    await db.productImage.delete({ where: { id: imageId } });
    if (img.isMain) {
      const first = await db.productImage.findFirst({ where: { productId: id }, orderBy: { sortOrder: "asc" } });
      if (first) await db.productImage.update({ where: { id: first.id }, data: { isMain: true } });
    }
  } else if (op === "color") {
    const color = String(fd.get("color") ?? "").trim().slice(0, 40) || null;
    await db.productImage.update({ where: { id: imageId }, data: { color } });
  } else if (op === "left" || op === "right") {
    const all = await db.productImage.findMany({ where: { productId: id }, orderBy: { sortOrder: "asc" } });
    const idx = all.findIndex((a) => a.id === imageId);
    const swap = all[op === "left" ? idx - 1 : idx + 1];
    if (swap) await db.$transaction(all.map((a, i) => db.productImage.update({ where: { id: a.id }, data: { sortOrder: a.id === imageId ? (op === "left" ? i - 1 : i + 1) : a.id === swap.id ? idx : i } })));
  }
  await audit({ type: "staff", id: me.id, name: me.name }, `product.image_${op}`, { entity: "Product", entityId: id });
  revalidatePath("/catalogo");
  redirect(`/painel/produtos/${id}#fotos`);
}
