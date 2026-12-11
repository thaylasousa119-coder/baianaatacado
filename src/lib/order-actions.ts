"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Department, PickupMethod } from "@prisma/client";
import { audit } from "./audit";
import { clientIp, requireApprovedCustomer } from "./auth";
import { db } from "./db";
import { DEPT_LABEL } from "./labels";
import { brl } from "./money";
import { notifyAdmins } from "./notify";
import { OrderError, cancelOrder, createOrderFromCart } from "./orders";
import { rateLimit } from "./ratelimit";

export async function placeOrderAction(fd: FormData) {
  const c = await requireApprovedCustomer();
  const dep = String(fd.get("department")) as Department;
  if (!["ACESSORIOS", "PECAS"].includes(dep)) redirect("/carrinho");
  const rawMethod = String(fd.get("pickupMethod"));
  const pickupMethod = (["SHIPPING", "COURIER_PICKUP", "STORE_PICKUP"].includes(rawMethod) ? rawMethod : "STORE_PICKUP") as PickupMethod;
  // Endereço de entrega vem do cadastro (não do formulário), para não aceitar texto arbitrário.
  const shippingAddress = `${c.street}, ${c.number}${c.complement ? ` (${c.complement})` : ""} — ${c.district}, ${c.city}/${c.state} · CEP ${c.cep.replace(/^(\d{5})(\d{3})$/, "$1-$2")}`;
  const pickupPerson = String(fd.get("pickupPerson") ?? "").slice(0, 120);
  const notes = String(fd.get("notes") ?? "").slice(0, 1000);
  const depSlug = dep === "ACESSORIOS" ? "acessorios" : "pecas";
  if (!rateLimit(`order:${c.id}`, 10, 10 * 60 * 1000)) redirect(`/carrinho/finalizar?dep=${depSlug}&erro=${encodeURIComponent("Muitos pedidos seguidos. Aguarde alguns minutos.")}`);
  if (pickupMethod === "COURIER_PICKUP" && pickupPerson.trim().length < 2) {
    redirect(`/carrinho/finalizar?dep=${depSlug}&erro=${encodeURIComponent("Informe o nome de quem vai buscar o pedido.")}`);
  }
  let number: string;
  try {
    const order = await createOrderFromCart({ customerId: c.id, department: dep, pickupMethod, pickupPerson, shippingAddress, notes });
    number = order.number;
    await audit({ type: "customer", id: c.id, name: c.storeName }, "order.create", { entity: "Order", entityId: order.id, after: { number: order.number, total: order.total.toString() }, ip: await clientIp() });
    await notifyAdmins("order.new", `Novo pedido ${order.number}`, `${c.storeName} · ${DEPT_LABEL[dep]} · ${brl(order.total)} · ${order.items.length} itens`, `/painel/pedidos/${order.id}`);
  } catch (e) {
    if (e instanceof OrderError) redirect(`/carrinho?erro=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath("/", "layout");
  redirect(`/pedidos/${number}?novo=1`);
}

export async function repeatOrderAction(fd: FormData) {
  const c = await requireApprovedCustomer();
  const o = await db.order.findFirst({ where: { number: String(fd.get("number")), customerId: c.id }, include: { items: { include: { variant: { include: { product: true } } } } } });
  if (!o) redirect("/pedidos");
  const skipped: string[] = [];
  let added = 0;
  for (const it of o.items) {
    const v = it.variant;
    if (!v.active || v.product.status !== "ACTIVE" || v.stock <= 0) { skipped.push(it.productName); continue; }
    const qty = Math.min(it.quantity, v.stock);
    await db.cartItem.upsert({
      where: { customerId_variantId: { customerId: c.id, variantId: v.id } },
      create: { customerId: c.id, variantId: v.id, quantity: Math.max(qty, v.minQty) },
      update: { quantity: Math.max(qty, v.minQty) },
    });
    added++;
  }
  revalidatePath("/", "layout");
  const msg = skipped.length ? `${added} itens voltaram ao carrinho. Indisponíveis agora: ${skipped.join(", ")}.` : `${added} itens voltaram ao carrinho com os preços de hoje.`;
  redirect(`/carrinho?ok=${encodeURIComponent(msg)}`);
}

export async function customerCancelAction(fd: FormData) {
  const c = await requireApprovedCustomer();
  const o = await db.order.findFirst({ where: { number: String(fd.get("number")), customerId: c.id } });
  if (!o) redirect("/pedidos");
  try {
    await cancelOrder(o.id, String(fd.get("reason") ?? ""), { customer: true });
    await audit({ type: "customer", id: c.id, name: c.storeName }, "order.cancel", { entity: "Order", entityId: o.id, reason: String(fd.get("reason")) });
    await notifyAdmins("order.cancelled", `Pedido ${o.number} cancelado pelo lojista`, `${c.storeName}: ${String(fd.get("reason"))}`, `/painel/pedidos/${o.id}`);
  } catch (e) {
    if (e instanceof OrderError) redirect(`/pedidos/${o.number}?erro=${encodeURIComponent(e.message)}`);
    throw e;
  }
  redirect(`/pedidos/${o.number}?ok=Pedido+cancelado.`);
}
