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
