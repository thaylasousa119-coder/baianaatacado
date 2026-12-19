import { Prisma, type Department, type OrderStatus, type PickupMethod } from "@prisma/client";
import { db } from "./db";
import { unitPrice } from "./pricing";
import { DEPT_LABEL, DEPT_PREFIX, ORDER_STATUS_LABEL, PICKUP_LABEL } from "./labels";
import { brl } from "./money";
import { formatDocument, formatPhone, waNumber } from "./br";
import { getSettings } from "./settings";

export class OrderError extends Error {}

type CreateInput = {
  customerId: string;
  department: Department;
  pickupMethod: PickupMethod;
  shippingAddress?: string | null;
  pickupPerson?: string | null;
  notes?: string | null;
};

/**
 * Cria o pedido a partir do carrinho do departamento, numa transação:
 *  1. revalida o lojista (aprovado), produtos ativos, preço atual e estoque;
 *  2. baixa o estoque com UPDATE condicional (stock >= qtd), o que impede venda duplicada
 *     mesmo com dois pedidos ao mesmo tempo;
 *  3. grava pedido, itens, histórico e movimentação de estoque;
 *  4. esvazia só o carrinho daquele departamento.
 * O pedido existe no banco ANTES de o lojista ser levado ao WhatsApp.
 */
export async function createOrderFromCart(input: CreateInput) {
  const settings = await getSettings();
  return db.$transaction(
    async (tx) => {
      const customer = await tx.customer.findUnique({ where: { id: input.customerId } });
      if (!customer || customer.status !== "APPROVED") throw new OrderError("Seu cadastro não está aprovado para comprar.");

      const items = await tx.cartItem.findMany({
        where: { customerId: input.customerId, variant: { product: { department: input.department } } },
        include: { variant: { include: { product: true, priceTiers: true } } },
        orderBy: { createdAt: "asc" },
      });
      if (items.length === 0) throw new OrderError("Seu carrinho deste departamento está vazio.");

      let total = new Prisma.Decimal(0);
      const lines = [] as {
        variantId: string; productName: string; sku: string; model: string | null; color: string | null;
        unitPrice: Prisma.Decimal; quantity: number; subtotal: Prisma.Decimal;
      }[];

      for (const it of items) {
        const v = it.variant;
        if (!v.active || v.product.status !== "ACTIVE") throw new OrderError(`"${v.product.name}" não está mais disponível. Remova do carrinho.`);
        if (it.quantity < v.minQty) throw new OrderError(`"${v.product.name}" exige no mínimo ${v.minQty} unidades.`);
        const updated = await tx.$executeRaw`UPDATE "Variant" SET stock = stock - ${it.quantity}, "updatedAt" = now() WHERE id = ${v.id} AND stock >= ${it.quantity}`;
        if (updated !== 1) {
          const fresh = await tx.variant.findUnique({ where: { id: v.id }, select: { stock: true } });
          throw new OrderError(`Estoque insuficiente para "${v.product.name}${v.color ? ` ${v.color}` : ""}". Disponível agora: ${fresh?.stock ?? 0}.`);
        }
        const price = unitPrice(v, v.priceTiers, it.quantity);
        const subtotal = price.mul(it.quantity);
        total = total.add(subtotal);
        lines.push({ variantId: v.id, productName: v.product.name, sku: v.sku, model: v.model, color: v.color, unitPrice: price, quantity: it.quantity, subtotal });
      }

      if (settings.minOrderValue && total.lt(settings.minOrderValue) && !lines.some((l) => l.unitPrice.isZero())) {
        throw new OrderError(`O valor mínimo por pedido é ${brl(settings.minOrderValue)}.`);
      }

      const counter = await tx.$queryRaw<{ value: number }[]>`
        INSERT INTO "OrderCounter" (department, value) VALUES (${input.department}::"Department", 1)
        ON CONFLICT (department) DO UPDATE SET value = "OrderCounter".value + 1
        RETURNING value`;
      const number = `${DEPT_PREFIX[input.department]}-${String(counter[0].value).padStart(6, "0")}`;

      const order = await tx.order.create({
        data: {
          number,
          department: input.department,
          customerId: input.customerId,
          pickupMethod: input.pickupMethod,
          pickupPerson: input.pickupMethod === "COURIER_PICKUP" ? input.pickupPerson?.trim() || null : null,
          shippingAddress: input.pickupMethod === "SHIPPING" ? input.shippingAddress?.trim() || null : null,
          notes: input.notes?.trim() || null,
          total,
          items: { create: lines },
          events: { create: { toStatus: "RECEIVED", byCustomer: true, note: "Pedido enviado pelo lojista" } },
        },
        include: { items: true },
      });
      await tx.stockMovement.createMany({
        data: lines.map((l) => ({ variantId: l.variantId, delta: -l.quantity, reason: "ORDER_RESERVE", orderId: order.id })),
      });
      await tx.cartItem.deleteMany({ where: { id: { in: items.map((i) => i.id) } } });
      return order;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 20_000 },
  );
}

const ALLOWED_NEXT: Record<OrderStatus, OrderStatus[]> = {
  RECEIVED: ["CHECKING", "AWAITING_PAYMENT", "PAID", "SEPARATING"],
  CHECKING: ["AWAITING_PAYMENT", "PAID", "SEPARATING"],
  AWAITING_PAYMENT: ["PAID", "SEPARATING"],
  PAID: ["SEPARATING", "READY_FOR_PICKUP"],
  SEPARATING: ["READY_FOR_PICKUP", "AWAITING_PAYMENT", "PAID"],
  READY_FOR_PICKUP: ["PICKED_UP", "COMPLETED"],
  PICKED_UP: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function nextStatuses(s: OrderStatus): OrderStatus[] {
  return ALLOWED_NEXT[s];
}

export async function changeOrderStatus(orderId: string, to: OrderStatus, staffId: string, note?: string | null) {
  if (to === "CANCELLED") throw new OrderError("Use o cancelamento, que exige justificativa.");
  return db.$transaction(async (tx) => {
    const o = await tx.$queryRaw<{ status: OrderStatus }[]>`SELECT status FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
    if (!o[0]) throw new OrderError("Pedido não encontrado.");
    const from = o[0].status;
    if (!ALLOWED_NEXT[from].includes(to)) throw new OrderError(`Não é possível ir de "${ORDER_STATUS_LABEL[from]}" para "${ORDER_STATUS_LABEL[to]}".`);
    await tx.order.update({
      where: { id: orderId },
      data: { status: to, ...(to === "PAID" ? { paidAt: new Date() } : {}) },
    });
    await tx.orderEvent.create({ data: { orderId, fromStatus: from, toStatus: to, staffId, note: note?.trim() || null } });
    return { from, to };
  });
}

/** Cancela com justificativa obrigatória e devolve o estoque reservado (se ainda não foi retirado). */
export async function cancelOrder(orderId: string, reason: string, actor: { staffId?: string; customer?: boolean }) {
  const r = reason?.trim();
  if (!r || r.length < 5) throw new OrderError("Informe a justificativa do cancelamento (mínimo 5 caracteres).");
  return db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ status: OrderStatus }[]>`SELECT status FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
    if (!rows[0]) throw new OrderError("Pedido não encontrado.");
    const from = rows[0].status;
    if (["CANCELLED", "PICKED_UP", "COMPLETED"].includes(from)) throw new OrderError("Este pedido não pode mais ser cancelado.");
    if (actor.customer && !["RECEIVED", "CHECKING", "AWAITING_PAYMENT"].includes(from)) {
      throw new OrderError("Este pedido já está em andamento. Fale com o atendimento para cancelar.");
    }
    const items = await tx.orderItem.findMany({ where: { orderId } });
    for (const it of items) {
      await tx.variant.update({ where: { id: it.variantId }, data: { stock: { increment: it.quantity } } });
    }
    await tx.stockMovement.createMany({
      data: items.map((it) => ({ variantId: it.variantId, delta: it.quantity, reason: "ORDER_RELEASE", orderId, staffId: actor.staffId ?? null })),
    });
    await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED", cancelReason: r } });
    await tx.orderEvent.create({ data: { orderId, fromStatus: from, toStatus: "CANCELLED", note: r, staffId: actor.staffId ?? null, byCustomer: Boolean(actor.customer) } });
    return { from };
  });
}

/** Texto do pedido para o WhatsApp do departamento. */
export async function whatsappOrderLink(orderId: string) {
  const s = await getSettings();
  const o = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, customer: true } });
  const lines = o.items.map((i) => {
    const desc = [i.productName, i.model, i.color].filter(Boolean).join(" · ");
    return `• ${i.quantity}x ${desc}\n   SKU ${i.sku} — ${Number(i.unitPrice) === 0 ? "preço sob consulta" : `${brl(i.unitPrice)} un. = ${brl(i.subtotal)}`}`;
  });
  const text = [
    `*Pedido ${o.number}* — ${DEPT_LABEL[o.department]}`,
    ``,
    `*Lojista:* ${o.customer.storeName}`,
    `*Responsável:* ${o.customer.responsibleName}`,
    o.customer.document ? `*CPF/CNPJ:* ${formatDocument(o.customer.document)}` : null,
    `*WhatsApp:* ${formatPhone(o.customer.whatsapp)}`,
    ``,
    ...lines,
    ``,
    `*Total:* ${Number(o.total) === 0 ? "sob consulta" : brl(o.total)}${Number(o.total) > 0 && o.items.some((i) => Number(i.unitPrice) === 0) ? " + itens com preço sob consulta" : ""}`,
    o.pickupMethod === "SHIPPING"
      ? `*Entrega:* envio para ${o.shippingAddress ?? "o endereço do cadastro"} (frete a combinar)`
      : `*Retirada:* ${PICKUP_LABEL[o.pickupMethod]}${o.pickupPerson ? ` — quem busca: ${o.pickupPerson}` : ""}`,
    o.notes ? `*Observações:* ${o.notes}` : null,
    ``,
    `Aguardo a confirmação do pedido e do pagamento.`,
  ].filter((l) => l !== null).join("\n");
  const phone = o.department === "ACESSORIOS" ? s.whatsappAcessorios : s.whatsappPecas;
  return { url: `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`, text, phone };
}
