import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { StatusBadge } from "@/components/StatusBadge";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEPT_SHORT, ORDER_STATUS_LABEL } from "@/lib/labels";
import { brl } from "@/lib/money";

const OPEN: OrderStatus[] = ["RECEIVED", "CHECKING", "AWAITING_PAYMENT", "PAID", "SEPARATING", "READY_FOR_PICKUP"];

export default async function PedidosAdmin({ searchParams }: { searchParams: Promise<{ status?: string; dep?: string; q?: string; vendedor?: string; de?: string; ate?: string }> }) {
  await requireStaff("orders.view");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const where: Prisma.OrderWhereInput = {
    ...(sp.status === "abertos" || !sp.status ? { status: { in: OPEN } } : sp.status === "todos" ? {} : { status: sp.status as OrderStatus }),
    ...(sp.dep === "ACESSORIOS" || sp.dep === "PECAS" ? { department: sp.dep } : {}),
    ...(sp.vendedor ? { customer: { sellerId: sp.vendedor } } : {}),
    ...(sp.de || sp.ate ? { createdAt: { ...(sp.de ? { gte: new Date(`${sp.de}T00:00:00-03:00`) } : {}), ...(sp.ate ? { lte: new Date(`${sp.ate}T23:59:59-03:00`) } : {}) } } : {}),
    ...(q ? { OR: [{ number: { contains: q, mode: "insensitive" } }, { customer: { storeName: { contains: q, mode: "insensitive" } } }, { customer: { responsibleName: { contains: q, mode: "insensitive" } } }, { items: { some: { OR: [{ productName: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } } }] } : {}),
  };
  const [orders, sellers] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { customer: { select: { storeName: true, seller: { select: { name: true } } } }, _count: { select: { items: true } } } }),
    db.staffUser.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div>
      <div className="admin-head"><div><div className="eyebrow">Operação</div><h1 style={{ marginTop: 6 }}>Pedidos</h1></div></div>
      <form className="card flat" style={{ marginBottom: 16 }}>
        <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <div className="field"><label>Busca</label><input className="input" name="q" defaultValue={q} placeholder="Nº, cliente, produto ou SKU" /></div>
          <div className="field"><label>Status</label><select className="select" name="status" defaultValue={sp.status ?? "abertos"}><option value="abertos">Em aberto</option><option value="todos">Todos</option>{Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="field"><label>Departamento</label><select className="select" name="dep" defaultValue={sp.dep ?? ""}><option value="">Todos</option><option value="ACESSORIOS">Acessórios</option><option value="PECAS">Peças</option></select></div>
          <div className="field"><label>Vendedor</label><select className="select" name="vendedor" defaultValue={sp.vendedor ?? ""}><option value="">Todos</option>{sellers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div className="field"><label>De</label><input className="input" type="date" name="de" defaultValue={sp.de} /></div>
          <div className="field"><label>Até</label><input className="input" type="date" name="ate" defaultValue={sp.ate} /></div>
        </div>
        <button className="btn btn-dark btn-sm" style={{ marginTop: 12 }}>Filtrar</button>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Pedido</th><th>Data</th><th>Lojista</th><th>Depto.</th><th>Itens</th><th>Status</th><th className="num">Total</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/painel/pedidos/${o.id}`} style={{ color: "var(--blue)", fontWeight: 600 }}>{o.number}</Link></td>
                <td className="small">{o.createdAt.toLocaleString("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" })}</td>
                <td>{o.customer.storeName}{o.customer.seller && <div className="tiny muted">{o.customer.seller.name}</div>}</td>
                <td>{DEPT_SHORT[o.department]}</td>
                <td>{o._count.items}</td>
                <td><StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} /></td>
                <td className="num">{brl(o.total)}</td>
              </tr>
            ))}
            {!orders.length && <tr><td colSpan={7} className="muted" style={{ textAlign: "center", padding: 32 }}>Nenhum pedido encontrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
