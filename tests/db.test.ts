/**
 * Testes contra o PostgreSQL real (DATABASE_URL). Criam dados com prefixo TEST- e limpam no fim.
 * Rodar só em banco de desenvolvimento/homologação.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { cancelOrder, createOrderFromCart, OrderError } from "@/lib/orders";
import { searchProductIds, buildSearchText } from "@/lib/catalog";
import { audit, verifyAuditChain } from "@/lib/audit";

const tag = `TEST-${Date.now()}`;
let customers: string[] = [];
let variantId = "";
let productId = "";

beforeAll(async () => {
  if (process.env.NODE_ENV === "production") throw new Error("não rode testes em produção");
  const p = await db.product.create({
    data: {
      name: `${tag} Case teste azul`, slug: tag.toLowerCase(), department: "ACESSORIOS", status: "ACTIVE",
      searchText: buildSearchText({ name: `${tag} Case teste`, compatibility: ["iPhone 15"] }, [{ sku: `${tag}-A`, color: "Azul", model: "iPhone 15" }]),
      variants: { create: { sku: `${tag}-A`, model: "iPhone 15", color: "Azul", wholesalePrice: "10.00", stock: 5 } },
    },
    include: { variants: true },
  });
  productId = p.id;
  variantId = p.variants[0].id;
  for (let i = 0; i < 4; i++) {
    const c = await db.customer.create({
      data: { responsibleName: "Teste", storeName: `${tag} loja ${i}`, email: `${tag.toLowerCase()}-${i}@t.local`, whatsapp: "84999990000", cep: "59600000", street: "R", number: "1", district: "C", city: "Mossoró", state: "RN", passwordHash: "x", status: i === 3 ? "PENDING_APPROVAL" : "APPROVED", acceptedTermsAt: new Date() },
    });
    customers.push(c.id);
  }
});

afterAll(async () => {
  const orders = await db.order.findMany({ where: { customerId: { in: customers } }, select: { id: true } });
  await db.stockMovement.deleteMany({ where: { variantId } });
  await db.orderItem.deleteMany({ where: { orderId: { in: orders.map((o) => o.id) } } });
  await db.orderEvent.deleteMany({ where: { orderId: { in: orders.map((o) => o.id) } } });
  await db.order.deleteMany({ where: { id: { in: orders.map((o) => o.id) } } });
  await db.cartItem.deleteMany({ where: { customerId: { in: customers } } });
  await db.customer.deleteMany({ where: { id: { in: customers } } });
  await db.product.delete({ where: { id: productId } });
  await db.$disconnect();
});

describe("pedidos e estoque", () => {
  it("não vende mais do que o estoque, mesmo com pedidos simultâneos", async () => {
    // 3 lojistas querem 3 unidades cada; só existem 5.
    for (const c of customers.slice(0, 3)) await db.cartItem.create({ data: { customerId: c, variantId, quantity: 3 } });
    const results = await Promise.allSettled(customers.slice(0, 3).map((c) => createOrderFromCart({ customerId: c, department: "ACESSORIOS", pickupMethod: "STORE_PICKUP" })));
    const ok = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r) => r.status === "rejected");
    expect(ok.length).toBe(1);
    expect(failed.every((f) => (f as PromiseRejectedResult).reason instanceof OrderError)).toBe(true);
    const v = await db.variant.findUniqueOrThrow({ where: { id: variantId } });
    expect(v.stock).toBe(2);
  });

  it("gera número único por departamento e grava preço do momento", async () => {
    const o = await db.order.findFirstOrThrow({ where: { customerId: { in: customers } }, include: { items: true } });
    expect(o.number).toMatch(/^AC-\d{6}$/);
    expect(o.items[0].unitPrice.toString()).toBe("10");
    expect(o.total.toString()).toBe("30");
  });

  it("cancelamento exige justificativa e devolve o estoque", async () => {
    const o = await db.order.findFirstOrThrow({ where: { customerId: { in: customers } } });
    await expect(cancelOrder(o.id, "", { staffId: undefined })).rejects.toThrow(/justificativa/);
    await cancelOrder(o.id, "Teste de cancelamento", {});
    const v = await db.variant.findUniqueOrThrow({ where: { id: variantId } });
    expect(v.stock).toBe(5);
    await expect(cancelOrder(o.id, "de novo não", {})).rejects.toThrow();
  });

  it("lojista não aprovado não consegue fechar pedido", async () => {
    await db.cartItem.create({ data: { customerId: customers[3], variantId, quantity: 1 } });
    await expect(createOrderFromCart({ customerId: customers[3], department: "ACESSORIOS", pickupMethod: "STORE_PICKUP" })).rejects.toThrow(/aprovado/);
  });

  it("banco recusa estoque negativo", async () => {
    await expect(db.variant.update({ where: { id: variantId }, data: { stock: -1 } })).rejects.toThrow();
  });
});

describe("busca", () => {
  it("acha por modelo + cor e tolera erro de digitação", async () => {
    const a = await searchProductIds({ q: "iphone 15 azul" });
    expect(a.ids).toContain(productId);
    const b = await searchProductIds({ q: `${tag.toLowerCase()} case tste` });
    expect(b.ids).toContain(productId);
  });
});

describe("auditoria", () => {
  it("é encadeada e o banco impede alteração", async () => {
    await audit({ type: "system" }, "test.event", { entity: "Test", after: { a: 1, z: { y: 2, b: 3 } } });
    const chain = await verifyAuditChain();
    expect(chain.ok).toBe(true);
    const last = await db.auditLog.findFirstOrThrow({ orderBy: { id: "desc" } });
    await expect(db.auditLog.update({ where: { id: last.id }, data: { action: "hack" } })).rejects.toThrow();
    await expect(db.auditLog.delete({ where: { id: last.id } })).rejects.toThrow();
  });
});
