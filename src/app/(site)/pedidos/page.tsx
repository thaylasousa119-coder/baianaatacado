import Link from "next/link";
import { requireApprovedCustomer } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEPT_SHORT, ORDER_STATUS_LABEL } from "@/lib/labels";
import { brl } from "@/lib/money";
import { StatusBadge } from "@/components/StatusBadge";

export const metadata = { title: "Meus pedidos" };
export const dynamic = "force-dynamic";

export default async function Pedidos() {
  const c = await requireApprovedCustomer();
  const orders = await db.order.findMany({ where: { customerId: c.id }, orderBy: { createdAt: "desc" }, take: 100, include: { _count: { select: { items: true } } } });
  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 72, maxWidth: 980 }}>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)", marginBottom: 20 }}>Meus pedidos</h1>
      {orders.length === 0 ? (
        <div className="card" style={{ textAlign: "center" }}><h3>Você ainda não fez pedidos</h3><Link href="/catalogo" className="btn btn-primary" style={{ marginTop: 16 }}>Ir ao catálogo</Link></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Pedido</th><th>Data</th><th>Departamento</th><th>Itens</th><th>Status</th><th className="num">Total</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/pedidos/${o.number}`} style={{ color: "var(--blue)", fontWeight: 600 }}>{o.number}</Link></td>
                  <td>{o.createdAt.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}</td>
                  <td>{DEPT_SHORT[o.department]}</td>
                  <td>{o._count.items}</td>
                  <td><StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} /></td>
                  <td className="num">{brl(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
