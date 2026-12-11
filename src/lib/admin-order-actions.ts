"use server";
import { redirect } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { audit } from "./audit";
import { clientIp, requireStaff } from "./auth";
import { db } from "./db";
import { ORDER_STATUS_LABEL } from "./labels";
import { notifyAdmins } from "./notify";
import { OrderError, cancelOrder, changeOrderStatus } from "./orders";

const go = (id: string, k: "ok" | "erro", m: string) => redirect(`/painel/pedidos/${id}?${k}=${encodeURIComponent(m)}`);

export async function orderStatusAction(fd: FormData) {
  const me = await requireStaff("orders.update");
  const id = String(fd.get("id"));
  const to = String(fd.get("to")) as OrderStatus;
  if (!(to in ORDER_STATUS_LABEL)) go(id, "erro", "Status inválido.");
  try {
    const r = await changeOrderStatus(id, to, me.id, String(fd.get("note") ?? ""));
    await audit({ type: "staff", id: me.id, name: me.name }, "order.status", { entity: "Order", entityId: id, before: { status: r.from }, after: { status: to }, ip: await clientIp() });
    if (to === "PAID") {
      const o = await db.order.findUniqueOrThrow({ where: { id }, include: { customer: { select: { storeName: true } } } });
      await notifyAdmins("order.paid", `Pagamento confirmado · ${o.number}`, `${o.customer.storeName} · por ${me.name}`, `/painel/pedidos/${id}`);
    }
  } catch (e) {
    if (e instanceof OrderError) go(id, "erro", e.message);
    throw e;
  }
  go(id, "ok", `Pedido agora está "${ORDER_STATUS_LABEL[to]}".`);
}

export async function orderCancelAction(fd: FormData) {
  const me = await requireStaff("orders.cancel");
  const id = String(fd.get("id"));
  const reason = String(fd.get("reason") ?? "");
  try {
    const r = await cancelOrder(id, reason, { staffId: me.id });
    await audit({ type: "staff", id: me.id, name: me.name }, "order.cancel", { entity: "Order", entityId: id, before: { status: r.from }, after: { status: "CANCELLED" }, reason, ip: await clientIp() });
    const o = await db.order.findUniqueOrThrow({ where: { id } });
    await notifyAdmins("order.cancelled", `Pedido ${o.number} cancelado`, `Por ${me.name}: ${reason}`, `/painel/pedidos/${id}`);
  } catch (e) {
    if (e instanceof OrderError) go(id, "erro", e.message);
    throw e;
  }
  go(id, "ok", "Pedido cancelado e estoque devolvido.");
}
