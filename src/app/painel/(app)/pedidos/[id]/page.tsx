import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/Flash";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { orderCancelAction, orderStatusAction } from "@/lib/admin-order-actions";
import { db } from "@/lib/db";
import { DEPT_LABEL, ORDER_STATUS_LABEL, deliveryLine } from "@/lib/labels";
import { brl } from "@/lib/money";
import { nextStatuses } from "@/lib/orders";
import { formatPhone, waNumber } from "@/lib/br";

const fmt = (d: Date) => d.toLocaleString("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" });

export default async function PedidoAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const me = await requireStaff("orders.view");
  const { id } = await params;
  const sp = await searchParams;
  const o = await db.order.findUnique({ where: { id }, include: { items: true, customer: { include: { seller: { select: { name: true } } } }, events: { orderBy: { createdAt: "asc" }, include: { staff: { select: { name: true } } } } } });
  if (!o) notFound();
  const next = nextStatuses(o.status);
  const canCancel = !["CANCELLED", "PICKED_UP", "COMPLETED"].includes(o.status) && me.perms.has("orders.cancel");
  const readyMsg = o.pickupMethod === "SHIPPING" ? `Olá! Seu pedido ${o.number} da Baiana Celular Atacado está separado e pronto para envio.` : `Olá! Seu pedido ${o.number} da Baiana Celular Atacado está separado e disponível para retirada.`;
  return (
    <div className="stack" style={{ ["--gap" as string]: "20px" }}>
      <div className="admin-head">
        <div>
          <Link href="/painel/pedidos" className="small muted">← Pedidos</Link>
          <h1 style={{ marginTop: 6 }}>Pedido {o.number}</h1>
          <div className="row small" style={{ marginTop: 8 }}><StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} /><span className="muted">{DEPT_LABEL[o.department]} · {fmt(o.createdAt)}</span></div>
        </div>
        <a className="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href={`https://wa.me/${waNumber(o.customer.whatsapp)}${o.status === "READY_FOR_PICKUP" ? `?text=${encodeURIComponent(readyMsg)}` : ""}`}>WhatsApp do lojista</a>
      </div>
      <Flash sp={sp} />
      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <section className="card flat">
          <div className="table-wrap" style={{ border: 0 }}>
            <table className="table" style={{ minWidth: 0 }}>
              <thead><tr><th>Item</th><th className="num">Qtd.</th><th className="num">Unit.</th><th className="num">Subtotal</th></tr></thead>
              <tbody>
                {o.items.map((i) => <tr key={i.id}><td><b>{i.productName}</b><div className="tiny muted">{[i.model, i.color].filter(Boolean).join(" · ")} · {i.sku}</div></td><td className="num">{i.quantity}</td><td className="num">{brl(i.unitPrice)}</td><td className="num">{brl(i.subtotal)}</td></tr>)}
                <tr><td colSpan={3}><b>Total</b></td><td className="num total">{brl(o.total)}</td></tr>
              </tbody>
            </table>
          </div>
          <div className="small stack" style={{ marginTop: 14, ["--gap" as string]: "6px" }}>
            <div><b>Lojista:</b> <Link href={`/painel/lojistas/${o.customerId}`} style={{ color: "var(--blue)" }}>{o.customer.storeName}</Link> · {o.customer.responsibleName} · {formatPhone(o.customer.whatsapp)}</div>
            <div><b>Vendedor:</b> {o.customer.seller?.name ?? "—"}</div>
            <div><b>{deliveryLine(o).label}:</b> {deliveryLine(o).text}</div>
            {o.notes && <div><b>Observações:</b> {o.notes}</div>}
            {o.cancelReason && <div style={{ color: "var(--bad)" }}><b>Cancelamento:</b> {o.cancelReason}</div>}
          </div>
        </section>
        <div className="stack" style={{ ["--gap" as string]: "20px" }}>
          {next.length > 0 && me.perms.has("orders.update") && (
            <form action={orderStatusAction} className="card flat stack" style={{ ["--gap" as string]: "10px" }}>
              <input type="hidden" name="id" value={o.id} />
              <h3>Avançar pedido</h3>
              <input className="input" name="note" placeholder="Observação (opcional)" />
              <div className="row">{next.map((s) => <SubmitButton key={s} name="to" value={s} className={s === "PAID" ? "btn btn-primary btn-sm" : "btn btn-ghost btn-sm"}>{ORDER_STATUS_LABEL[s]}</SubmitButton>)}</div>
              <p className="tiny muted">“Pagamento confirmado” só depois de conferir o pagamento. É isso que entra no faturamento.</p>
            </form>
          )}
          {canCancel && (
            <form action={orderCancelAction} className="card flat stack" style={{ ["--gap" as string]: "10px" }}>
              <input type="hidden" name="id" value={o.id} />
              <h3>Cancelar pedido</h3>
              <textarea className="textarea" name="reason" required minLength={5} placeholder="Justificativa obrigatória" style={{ minHeight: 70 }} />
              <SubmitButton className="btn btn-danger btn-sm" confirm="Cancelar o pedido? O estoque volta para o catálogo.">Cancelar pedido</SubmitButton>
            </form>
          )}
          <section className="card flat">
            <h3 style={{ marginBottom: 12 }}>Histórico</h3>
            <ul className="timeline">{o.events.map((e) => <li key={e.id}><b>{ORDER_STATUS_LABEL[e.toStatus]}</b><div className="tiny muted">{fmt(e.createdAt)} · {e.byCustomer ? "lojista" : e.staff?.name ?? "sistema"}{e.note ? ` · ${e.note}` : ""}</div></li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}
