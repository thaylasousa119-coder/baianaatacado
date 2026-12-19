import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/Flash";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { WhatsAppRedirect } from "@/components/WhatsAppRedirect";
import { requireApprovedCustomer } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEPT_LABEL, ORDER_STATUS_LABEL, deliveryLine } from "@/lib/labels";
import { brl, brlUn } from "@/lib/money";
import { customerCancelAction, repeatOrderAction } from "@/lib/order-actions";
import { whatsappOrderLink } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function Pedido({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ novo?: string; ok?: string; erro?: string }> }) {
  const c = await requireApprovedCustomer();
  const { number } = await params;
  const sp = await searchParams;
  // Isolamento: o pedido só é encontrado se for deste lojista.
  const o = await db.order.findFirst({ where: { number, customerId: c.id }, include: { items: true, events: { orderBy: { createdAt: "asc" } } } });
  if (!o) notFound();
  const wa = await whatsappOrderLink(o.id);
  const canCancel = ["RECEIVED", "CHECKING", "AWAITING_PAYMENT"].includes(o.status);
  const fmt = (d: Date) => d.toLocaleString("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" });

  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 72, maxWidth: 860 }}>
      {sp.novo && (
        <div className="card fade-up" style={{ marginBottom: 20, borderColor: "#bfe3cf", background: "var(--ok-bg)" }}>
          <h2 style={{ fontSize: "1.4rem" }}>Pedido {o.number} registrado</h2>
          <p className="small" style={{ margin: "8px 0 16px" }}>Agora é só enviar no WhatsApp de {DEPT_LABEL[o.department].toLowerCase()} para combinar o pagamento. Vamos abrir em instantes.</p>
          <WhatsAppRedirect url={wa.url} auto />
        </div>
      )}
      <Flash sp={sp} />
      <div className="row between" style={{ margin: "8px 0 20px" }}>
        <div>
          <div className="eyebrow">{DEPT_LABEL[o.department]}</div>
          <h1 style={{ fontSize: "clamp(1.5rem,3vw,2rem)", marginTop: 6 }}>Pedido {o.number}</h1>
          <p className="small muted">{fmt(o.createdAt)}</p>
        </div>
        <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr)", gap: 20 }}>
        <section className="card flat">
          <div className="table-wrap" style={{ border: 0 }}>
            <table className="table" style={{ minWidth: 0 }}>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id}><td>{i.quantity}x <b>{i.productName}</b><div className="tiny muted">{[i.model, i.color].filter(Boolean).join(" · ")} · {i.sku} · {brlUn(i.unitPrice)}{Number(i.unitPrice) === 0 ? "" : " un."}</div></td><td className="num">{brlUn(i.subtotal)}</td></tr>
                ))}
                <tr><td><b>Total</b>{Number(o.total) > 0 && o.items.some((i) => Number(i.unitPrice) === 0) && <div className="tiny muted">+ itens com preço sob consulta</div>}</td><td className="num total">{Number(o.total) === 0 ? "Sob consulta" : brl(o.total)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="small" style={{ marginTop: 12 }}><b>{deliveryLine(o).label}:</b> {deliveryLine(o).text}</p>
          {o.notes && <p className="small"><b>Observações:</b> {o.notes}</p>}
          {o.cancelReason && <p className="small" style={{ color: "var(--bad)" }}><b>Motivo do cancelamento:</b> {o.cancelReason}</p>}
        </section>

        <section className="card flat">
          <h3 style={{ marginBottom: 14 }}>Acompanhamento</h3>
          <ul className="timeline">
            {o.events.map((e) => <li key={e.id}><b>{ORDER_STATUS_LABEL[e.toStatus]}</b><div className="tiny muted">{fmt(e.createdAt)}{e.toStatus === "CANCELLED" && e.note ? ` · ${e.note}` : ""}</div></li>)}
          </ul>
        </section>

        <div className="row">
          {!sp.novo && o.status !== "CANCELLED" && <a href={wa.url} target="_blank" rel="noopener" className="btn btn-whatsapp">Falar sobre este pedido</a>}
          <form action={repeatOrderAction}><input type="hidden" name="number" value={o.number} /><SubmitButton className="btn btn-ghost">Repetir pedido</SubmitButton></form>
          <Link href="/pedidos" className="btn btn-ghost">Todos os pedidos</Link>
        </div>

        {canCancel && (
          <details className="card flat">
            <summary style={{ cursor: "pointer", fontWeight: 600 }}>Cancelar este pedido</summary>
            <form action={customerCancelAction} className="stack" style={{ marginTop: 14, ["--gap" as string]: "12px" }}>
              <input type="hidden" name="number" value={o.number} />
              <textarea className="textarea" name="reason" required minLength={5} placeholder="Conte o motivo do cancelamento" />
              <SubmitButton className="btn btn-danger" confirm="Cancelar este pedido?">Confirmar cancelamento</SubmitButton>
            </form>
          </details>
        )}
      </div>
    </div>
  );
}
