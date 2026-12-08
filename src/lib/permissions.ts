import type { StaffRole } from "@prisma/client";

/**
 * Permissões verificadas no servidor em toda ação administrativa.
 * Esconder botões na interface é só conveniência: a regra vale aqui.
 */
export const PERMISSIONS = {
  "dashboard.view": "Ver dashboard de vendas",
  "dashboard.financial": "Ver faturamento e margens",
  "customers.view": "Ver lojistas",
  "customers.create": "Cadastrar lojistas",
  "customers.approve": "Aprovar ou reprovar cadastros",
  "customers.block": "Bloquear e desbloquear lojistas",
  "customers.edit": "Editar dados de lojistas",
  "orders.view": "Ver pedidos",
  "orders.update": "Mudar status de pedidos",
  "orders.cancel": "Cancelar pedidos (com justificativa)",
  "products.view": "Ver produtos",
  "products.edit": "Criar e editar produtos, fotos e estoque",
  "products.prices": "Alterar preços e promoções",
  "products.cost": "Ver preço de custo",
  "catalog.categories": "Gerenciar categorias",
  "banners.manage": "Gerenciar banners e campanhas",
  "staff.manage": "Gerenciar equipe e acessos",
  "settings.manage": "Alterar configurações e informações da loja",
  "audit.view": "Ver auditoria",
} as const;

export type Permission = keyof typeof PERMISSIONS;
const ALL = Object.keys(PERMISSIONS) as Permission[];

export const ROLE_PERMISSIONS: Record<StaffRole, Permission[]> = {
  MASTER: ALL,
  MANAGER: ALL,
  // Definido pela Thay em 08/12/2026: vendedor aceita cliente e cancela pedido.
  SELLER: ["customers.view", "customers.create", "customers.approve", "orders.view", "orders.cancel", "products.view"],
};

export const ROLE_LABEL: Record<StaffRole, string> = {
  MASTER: "Master (CEO)",
  MANAGER: "CEO / Gestão",
  SELLER: "Vendedor",
};

export function effectivePermissions(u: { role: StaffRole; grants: string[]; revokes: string[] }): Set<Permission> {
  if (u.role === "MASTER") return new Set(ALL); // Master nunca perde acesso
  const set = new Set<Permission>(ROLE_PERMISSIONS[u.role]);
  for (const g of u.grants) if (g in PERMISSIONS) set.add(g as Permission);
  for (const r of u.revokes) set.delete(r as Permission);
  return set;
}

export function can(u: { role: StaffRole; grants: string[]; revokes: string[] }, p: Permission): boolean {
  return effectivePermissions(u).has(p);
}
