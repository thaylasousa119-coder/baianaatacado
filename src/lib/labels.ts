import type { CustomerStatus, Department, OrderStatus, PickupMethod } from "@prisma/client";

export const DEPARTMENTS: Department[] = ["ACESSORIOS", "PECAS"];

export const DEPT_LABEL: Record<Department, string> = {
  ACESSORIOS: "Acessórios",
  PECAS: "Peças, ferramentas e maquinários",
};
export const DEPT_SHORT: Record<Department, string> = { ACESSORIOS: "Acessórios", PECAS: "Peças" };
export const DEPT_SLUG: Record<Department, string> = { ACESSORIOS: "acessorios", PECAS: "pecas" };
export const DEPT_PREFIX: Record<Department, string> = { ACESSORIOS: "AC", PECAS: "PC" };
export function deptFromSlug(s?: string | null): Department | null {
  return s === "acessorios" ? "ACESSORIOS" : s === "pecas" ? "PECAS" : null;
}

export const CUSTOMER_STATUS_LABEL: Record<CustomerStatus, string> = {
  PENDING_VERIFICATION: "Aguardando verificação",
  PENDING_APPROVAL: "Aguardando aprovação",
  APPROVED: "Aprovado",
  REJECTED: "Reprovado",
  BLOCKED: "Bloqueado",
  INACTIVE: "Inativo",
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  RECEIVED: "Pedido recebido",
  CHECKING: "Aguardando conferência",
  AWAITING_PAYMENT: "Aguardando pagamento",
  PAID: "Pagamento confirmado",
  SEPARATING: "Em separação",
  READY_FOR_PICKUP: "Pronto para envio ou retirada",
  PICKED_UP: "Enviado ou retirado",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
};

export const ORDER_FLOW: OrderStatus[] = [
  "RECEIVED", "CHECKING", "AWAITING_PAYMENT", "PAID", "SEPARATING", "READY_FOR_PICKUP", "PICKED_UP", "COMPLETED",
];

/** Status em que o pagamento já foi confirmado (conta como faturamento). */
export const PAID_STATUSES: OrderStatus[] = ["PAID", "SEPARATING", "READY_FOR_PICKUP", "PICKED_UP", "COMPLETED"];

export const PICKUP_LABEL: Record<PickupMethod, string> = {
  SHIPPING: "Envio para o meu endereço",
  STORE_PICKUP: "Retirada na loja",
  COURIER_PICKUP: "Retirada por terceiro",
};

/** Linha de entrega/retirada exibida no pedido (site e painel). */
export function deliveryLine(o: { pickupMethod: PickupMethod; pickupPerson: string | null; shippingAddress?: string | null }) {
  if (o.pickupMethod === "SHIPPING") return { label: "Entrega", text: `Envio para ${o.shippingAddress ?? "o endereço do cadastro"} · frete a combinar` };
  if (o.pickupMethod === "COURIER_PICKUP") return { label: "Retirada", text: `Por terceiro${o.pickupPerson ? `: ${o.pickupPerson}` : ""}` };
  return { label: "Retirada", text: "Na loja, pelo próprio lojista" };
}
