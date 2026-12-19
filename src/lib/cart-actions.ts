"use server";
import { revalidatePath } from "next/cache";
import { requireApprovedCustomer } from "./auth";
import { db } from "./db";

export type CartResult = { ok: boolean; message: string; added?: number };

const MAX_QTY = 100_000;

async function upsertLine(customerId: string, variantId: string, qty: number, mode: "add" | "set") {
  const v = await db.variant.findUnique({ where: { id: variantId }, select: { active: true, minQty: true, stock: true, product: { select: { status: true, name: true } } } });
  if (!v || !v.active || v.product.status !== "ACTIVE") return `Produto indisponível.`;
  const current = await db.cartItem.findUnique({ where: { customerId_variantId: { customerId, variantId } } });
  const target = mode === "add" ? (current?.quantity ?? 0) + qty : qty;
  if (target <= 0) {
    if (current) await db.cartItem.delete({ where: { id: current.id } });
    return null;
  }
  if (target > MAX_QTY) return "Quantidade alta demais.";
  if (target > v.stock) return `"${v.product.name}": só ${v.stock} em estoque.`;
  await db.cartItem.upsert({
    where: { customerId_variantId: { customerId, variantId } },
    create: { customerId, variantId, quantity: Math.max(target, v.minQty) },
    update: { quantity: Math.max(target, v.minQty) },
  });
  return null;
}

/**
 * Compra em grade: confere TODAS as linhas no servidor (produto ativo, estoque, mínimo) antes de gravar.
 * Se alguma falhar, nada é adicionado e o lojista vê o que corrigir.
 */
export async function addGradeToCart(items: { variantId: string; qty: number }[]): Promise<CartResult & { errors?: Record<string, string> }> {
  const c = await requireApprovedCustomer();
  if (!Array.isArray(items)) return { ok: false, message: "Pedido inválido." };
  const merged = new Map<string, number>();
  for (const i of items.slice(0, 2000)) {
    if (typeof i?.variantId !== "string" || !Number.isInteger(i.qty) || i.qty <= 0 || i.qty > MAX_QTY) return { ok: false, message: "Quantidade inválida." };
    merged.set(i.variantId, (merged.get(i.variantId) ?? 0) + i.qty);
  }
  if (!merged.size) return { ok: false, message: "Escolha as quantidades." };
  const ids = [...merged.keys()];
  const res = await db.$transaction(async (tx) => {
    const vs = await tx.variant.findMany({ where: { id: { in: ids } }, select: { id: true, active: true, minQty: true, stock: true, model: true, color: true, product: { select: { status: true } } } });
    const cart = await tx.cartItem.findMany({ where: { customerId: c.id, variantId: { in: ids } }, select: { variantId: true, quantity: true } });
    const errors: Record<string, string> = {};
    for (const id of ids) {
      const v = vs.find((x) => x.id === id);
      const label = [v?.model, v?.color].filter(Boolean).join(" ") || "Item";
      const total = (cart.find((x) => x.variantId === id)?.quantity ?? 0) + merged.get(id)!;
      if (!v || !v.active || v.product.status !== "ACTIVE") errors[id] = `${label}: indisponível.`;
      else if (merged.get(id)! < v.minQty) errors[id] = `${label}: mínimo de ${v.minQty} un.`;
      else if (total > v.stock) errors[id] = `${label}: só ${v.stock} em estoque${total > merged.get(id)! ? " (somando o que já está no carrinho)" : ""}.`;
    }
    if (Object.keys(errors).length) return { errors };
    for (const id of ids) {
      await tx.cartItem.upsert({
        where: { customerId_variantId: { customerId: c.id, variantId: id } },
        create: { customerId: c.id, variantId: id, quantity: merged.get(id)! },
        update: { quantity: { increment: merged.get(id)! } },
      });
    }
    return { errors: null };
  });
  if (res.errors) return { ok: false, message: "Nada foi adicionado. Corrija: " + Object.values(res.errors).join(" "), errors: res.errors };
  revalidatePath("/", "layout");
  const units = [...merged.values()].reduce((a, b) => a + b, 0);
  return { ok: true, added: merged.size, message: `${units} un. em ${merged.size} ${merged.size === 1 ? "item" : "itens"} adicionadas ao carrinho.` };
}

/** Adiciona vários itens de uma vez (compra rápida). items = [{variantId, qty}] */
export async function addManyToCart(items: { variantId: string; qty: number }[]): Promise<CartResult> {
  const c = await requireApprovedCustomer();
  const clean = items.filter((i) => typeof i.variantId === "string" && Number.isInteger(i.qty) && i.qty > 0).slice(0, 300);
  if (!clean.length) return { ok: false, message: "Informe as quantidades." };
  const errors: string[] = [];
  let added = 0;
  for (const it of clean) {
    const err = await upsertLine(c.id, it.variantId, it.qty, "add");
    if (err) errors.push(err);
    else added++;
  }
  revalidatePath("/", "layout");
  if (errors.length) return { ok: added > 0, added, message: `${added} item(ns) adicionados. ${errors.join(" ")}` };
  return { ok: true, added, message: `${added} ${added === 1 ? "item adicionado" : "itens adicionados"} ao carrinho.` };
}

export async function setCartQty(fd: FormData) {
  const c = await requireApprovedCustomer();
  const variantId = String(fd.get("variantId"));
  const qty = Math.max(0, Math.floor(Number(fd.get("qty") ?? 0)));
  await upsertLine(c.id, variantId, qty, "set");
  revalidatePath("/", "layout");
}

export async function removeCartLine(fd: FormData) {
  const c = await requireApprovedCustomer();
  await db.cartItem.deleteMany({ where: { customerId: c.id, variantId: String(fd.get("variantId")) } });
  revalidatePath("/", "layout");
}
