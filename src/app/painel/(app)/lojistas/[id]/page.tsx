import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/Flash";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { customerAdminUpdateAction, customerDecisionAction, customerVerifyEmailManuallyAction } from "@/lib/admin-customer-actions";
import { db } from "@/lib/db";
import { CUSTOMER_STATUS_LABEL, ORDER_STATUS_LABEL, PAID_STATUSES } from "@/lib/labels";
import { brl } from "@/lib/money";
import { formatDocument, formatPhone, waNumber } from "@/lib/br";

const fmt = (d: Date) => d.toLocaleString("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" });

export default async function Lojista({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const me = await requireStaff("customers.view");
  const { id } = await params;
  const sp = await searchParams;
  const c = await db.customer.findUnique({
    where: { id },
    include: {
      seller: { select: { id: true, name: true } },
      statusEvents: { orderBy: { createdAt: "desc" }, include: { staff: { select: { name: true } } } },
      orders: { orderBy: { createdAt: "desc" }, take: 30 },
    },
  });
  if (!c) notFound();
  const [sellers, top] = await Promise.all([
    db.staffUser.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.$queryRaw<{ name: string; q: bigint }[]>`SELECT i."productName" AS name, sum(i.quantity) AS q FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId" WHERE o."customerId" = ${id} AND o.status <> 'CANCELLED' GROUP BY 1 ORDER BY q DESC LIMIT 5`,
  ]);
  const paid = c.orders.filter((o) => PAID_STATUSES.includes(o.status));
  const totalPaid = paid.reduce((a, o) => a + Number(o.total), 0);
  const valid = c.orders.filter((o) => o.status !== "CANCELLED");
  const last = valid[0];
  const first = valid[valid.length - 1];
  const freqDays = valid.length > 1 ? Math.round((last.createdAt.getTime() - first.createdAt.getTime()) / 86400000 / (valid.length - 1)) : null;
  const can = (p: Parameters<typeof me.perms.has>[0]) => me.perms.has(p);
  const firstName = c.responsibleName.split(" ")[0];
  const approvedMsg = `Olá, ${firstName}! Seu cadastro no atacado da Baiana Celular foi aprovado. Já pode entrar e ver preços e estoque: ${process.env.APP_URL ?? ""}/entrar`;

  return (
    <div className="stack" style={{ ["--gap" as string]: "20px" }}>
      <div className="admin-head">
        <div>
          <Link href="/painel/lojistas" className="small muted">← Lojistas</Link>
          <h1 style={{ marginTop: 6 }}>{c.storeName}</h1>
          <div className="row small" style={{ marginTop: 8 }}><StatusBadge status={c.status} label={CUSTOMER_STATUS_LABEL[c.status]} />{c.emailVerifiedAt ? <span className="badge ok">E-mail verificado</span> : <span className="badge warn">E-mail não verificado</span>}{c.marketingConsent && <span className="badge info">Aceita ofertas</span>}</div>
        </div>
        <a className="btn btn-whatsapp btn-sm" href={`https://wa.me/${waNumber(c.whatsapp)}${c.status === "APPROVED" ? `?text=${encodeURIComponent(approvedMsg)}` : ""}`} target="_blank" rel="noopener">WhatsApp do lojista</a>
      </div>
      <Flash sp={sp} />

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="stack" style={{ ["--gap" as string]: "20px" }}>
          <section className="card flat small stack" style={{ ["--gap" as string]: "6px" }}>
            <h3 style={{ marginBottom: 6 }}>Dados cadastrais</h3>
            <div><b>Responsável:</b> {c.responsibleName}</div>
            <div><b>E-mail:</b> {c.email}</div>
            <div><b>WhatsApp:</b> {formatPhone(c.whatsapp)}</div>
            <div><b>CPF/CNPJ:</b> {c.document ? formatDocument(c.document) : "não informado"}</div>
            <div><b>Endereço:</b> {c.street}, {c.number}{c.complement ? ` – ${c.complement}` : ""} · {c.district} · {c.city}/{c.state} · CEP {c.cep}</div>
            <div><b>Cadastro:</b> {fmt(c.createdAt)} · <b>Último acesso:</b> {c.lastLoginAt ? fmt(c.lastLoginAt) : "nunca"}</div>
            {c.statusReason && <div><b>Justificativa atual:</b> {c.statusReason}</div>}
          </section>

          <section className="card flat stack" style={{ ["--gap" as string]: "12px" }}>
            <h3>Decisão</h3>
            {c.status !== "APPROVED" && c.status !== "BLOCKED" && can("customers.approve") && (
              <form action={customerDecisionAction}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="op" value="approve" /><SubmitButton className="btn btn-primary btn-block" confirm={`Aprovar ${c.storeName}? Ele passa a ver preços e fazer pedidos.`}>Aprovar lojista</SubmitButton></form>
            )}
            {c.status === "PENDING_VERIFICATION" && can("customers.approve") && (
              <form action={customerVerifyEmailManuallyAction}><input type="hidden" name="id" value={c.id} /><SubmitButton className="btn btn-ghost btn-block btn-sm">Confirmei o e-mail com o cliente</SubmitButton></form>
            )}
            {c.status === "BLOCKED" && can("customers.block") && (
              <form action={customerDecisionAction}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="op" value="unblock" /><SubmitButton className="btn btn-primary btn-block">Desbloquear</SubmitButton></form>
            )}
            {(can("customers.approve") || can("customers.block")) && (
              <form action={customerDecisionAction} className="stack" style={{ ["--gap" as string]: "8px" }}>
                <input type="hidden" name="id" value={c.id} />
                <textarea className="textarea" name="reason" placeholder="Justificativa (obrigatória para reprovar, bloquear ou inativar)" style={{ minHeight: 70 }} />
                <div className="row">
                  {can("customers.approve") && c.status !== "REJECTED" && c.status !== "APPROVED" && <SubmitButton className="btn btn-danger btn-sm" name="op" value="reject">Reprovar</SubmitButton>}
                  {can("customers.block") && c.status !== "BLOCKED" && <SubmitButton className="btn btn-danger btn-sm" name="op" value="block" confirm="Bloquear este lojista? Ele perde o acesso na hora.">Bloquear compras</SubmitButton>}
                  {can("customers.block") && c.status === "APPROVED" && <SubmitButton className="btn btn-ghost btn-sm" name="op" value="inactivate">Inativar</SubmitButton>}
                </div>
              </form>
            )}
          </section>

          <form action={customerAdminUpdateAction} className="card flat stack" style={{ ["--gap" as string]: "12px" }}>
            <input type="hidden" name="id" value={c.id} />
            <h3>Ficha comercial</h3>
            <div className="field"><label>Vendedor responsável</label>
              <select className="select" name="sellerId" defaultValue={c.sellerId ?? ""} disabled={!can("customers.edit")}>
                <option value="">Nenhum</option>
                {sellers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="field"><label>Observações internas e histórico de contatos</label><textarea className="textarea" name="internalNotes" defaultValue={c.internalNotes ?? ""} placeholder="Ex.: 12/12 ligou pedindo cases MagSafe; retornar sexta." /></div>
            <SubmitButton className="btn btn-dark btn-sm">Salvar ficha</SubmitButton>
          </form>
        </div>

        <div className="stack" style={{ ["--gap" as string]: "20px" }}>
          <div className="kpis" style={{ gridTemplateColumns: "repeat(2,1fr)" }}>
            <div className="kpi"><span>Pedidos</span><b>{valid.length}</b><small>{c.orders.length - valid.length} cancelados</small></div>
            <div className="kpi"><span>Comprado (pago)</span><b>{brl(totalPaid)}</b><small>ticket {paid.length ? brl(totalPaid / paid.length) : "—"}</small></div>
            <div className="kpi"><span>Último pedido</span><b style={{ fontSize: "1.1rem" }}>{last ? last.createdAt.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" }) : "—"}</b><small>{last ? `${Math.floor((Date.now() - last.createdAt.getTime()) / 86400000)} dias atrás` : "nunca comprou"}</small></div>
            <div className="kpi"><span>Frequência</span><b style={{ fontSize: "1.1rem" }}>{freqDays !== null ? `a cada ${freqDays} dias` : "—"}</b><small>média entre pedidos</small></div>
          </div>
          {top.length > 0 && <section className="card flat"><h3 style={{ marginBottom: 10 }}>Mais comprados</h3>{top.map((t) => <div key={t.name} className="row between small" style={{ padding: "5px 0" }}><span>{t.name}</span><b>{Number(t.q)} un.</b></div>)}</section>}
          <section className="card flat">
            <h3 style={{ marginBottom: 10 }}>Pedidos</h3>
            {c.orders.length ? c.orders.map((o) => <Link key={o.id} href={`/painel/pedidos/${o.id}`} className="row between small" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}><span><b>{o.number}</b> · {o.createdAt.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}</span><span className="row" style={{ gap: 8 }}><StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />{brl(o.total)}</span></Link>) : <p className="small muted">Nenhum pedido.</p>}
          </section>
          <section className="card flat">
            <h3 style={{ marginBottom: 12 }}>Histórico do cadastro</h3>
            <ul className="timeline">{c.statusEvents.map((e) => <li key={e.id}><b>{CUSTOMER_STATUS_LABEL[e.toStatus]}</b><div className="tiny muted">{fmt(e.createdAt)} · {e.staff?.name ?? "sistema"}{e.reason ? ` · ${e.reason}` : ""}</div></li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}
