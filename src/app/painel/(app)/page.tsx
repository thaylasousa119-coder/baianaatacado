import Link from "next/link";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEPT_SHORT, ORDER_STATUS_LABEL, PAID_STATUSES } from "@/lib/labels";
import { brl } from "@/lib/money";
import { resolvePeriod } from "@/lib/period";
import { StatusBadge } from "@/components/StatusBadge";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ p?: string; de?: string; ate?: string }> }) {
  const me = await requireStaff();
  if (!me.perms.has("dashboard.view")) redirect(me.perms.has("orders.view") ? "/painel/pedidos" : "/painel/lojistas");
  const fin = me.perms.has("dashboard.financial");
  const sp = await searchParams;
  const per = resolvePeriod(sp.p, sp.de, sp.ate);
  const range = { gte: per.from, lte: per.to };
  const paid = Prisma.join(PAID_STATUSES.map((s) => Prisma.sql`${s}::"OrderStatus"`));
  const unpaid = Prisma.join(["RECEIVED", "CHECKING", "AWAITING_PAYMENT"].map((s) => Prisma.sql`${s}::"OrderStatus"`));

  const [byStatus, money, byDay, byHour, byDept, topProducts, topCats, topCustomers, newSignups, pendingApproval, inactive, lowStock, sellers, margin, recent, recurring] = await Promise.all([
    db.order.groupBy({ by: ["status"], where: { createdAt: range }, _count: true }),
    db.$queryRaw<{ paid: string | null; unpaid: string | null; paid_n: bigint }[]>`
      SELECT sum(total) FILTER (WHERE status IN (${paid})) AS paid, sum(total) FILTER (WHERE status IN (${unpaid})) AS unpaid, count(*) FILTER (WHERE status IN (${paid})) AS paid_n
      FROM "Order" WHERE "createdAt" BETWEEN ${per.from} AND ${per.to}`,
    db.$queryRaw<{ d: string; n: bigint; v: string }[]>`
      SELECT to_char(("createdAt" AT TIME ZONE 'America/Fortaleza')::date, 'DD/MM') AS d, count(*) AS n, coalesce(sum(total) FILTER (WHERE status <> 'CANCELLED'),0) AS v
      FROM "Order" WHERE "createdAt" BETWEEN ${per.from} AND ${per.to} GROUP BY 1, ("createdAt" AT TIME ZONE 'America/Fortaleza')::date ORDER BY ("createdAt" AT TIME ZONE 'America/Fortaleza')::date LIMIT 62`,
    db.$queryRaw<{ h: number; n: bigint }[]>`
      SELECT extract(hour FROM "createdAt" AT TIME ZONE 'America/Fortaleza')::int AS h, count(*) AS n FROM "Order" WHERE "createdAt" BETWEEN ${per.from} AND ${per.to} GROUP BY 1 ORDER BY 1`,
    db.$queryRaw<{ department: "ACESSORIOS" | "PECAS"; n: bigint; v: string }[]>`
      SELECT department, count(*) AS n, coalesce(sum(total) FILTER (WHERE status IN (${paid})),0) AS v FROM "Order" WHERE "createdAt" BETWEEN ${per.from} AND ${per.to} AND status <> 'CANCELLED' GROUP BY 1`,
    db.$queryRaw<{ name: string; q: bigint; v: string }[]>`
      SELECT i."productName" AS name, sum(i.quantity) AS q, sum(i.subtotal) AS v FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      WHERE o."createdAt" BETWEEN ${per.from} AND ${per.to} AND o.status <> 'CANCELLED' GROUP BY 1 ORDER BY q DESC LIMIT 8`,
    db.$queryRaw<{ name: string; q: bigint }[]>`
      SELECT coalesce(c.name, 'Sem categoria') AS name, sum(i.quantity) AS q FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId" JOIN "Variant" v ON v.id = i."variantId" JOIN "Product" p ON p.id = v."productId" LEFT JOIN "Category" c ON c.id = p."categoryId"
      WHERE o."createdAt" BETWEEN ${per.from} AND ${per.to} AND o.status <> 'CANCELLED' GROUP BY 1 ORDER BY q DESC LIMIT 6`,
    db.$queryRaw<{ id: string; store: string; n: bigint; v: string }[]>`
      SELECT c.id, c."storeName" AS store, count(*) AS n, sum(o.total) AS v FROM "Order" o JOIN "Customer" c ON c.id = o."customerId"
      WHERE o."createdAt" BETWEEN ${per.from} AND ${per.to} AND o.status <> 'CANCELLED' GROUP BY 1, 2 ORDER BY v DESC LIMIT 8`,
    db.customer.count({ where: { createdAt: range } }),
    db.customer.count({ where: { status: { in: ["PENDING_APPROVAL", "PENDING_VERIFICATION"] } } }),
    db.$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM "Customer" c WHERE c.status = 'APPROVED' AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE o."customerId" = c.id AND o."createdAt" > now() - interval '60 days')`,
    db.$queryRaw<{ id: string; name: string; sku: string; stock: number; minStock: number }[]>`
      SELECT p.id, p.name, v.sku, v.stock, v."minStock" FROM "Variant" v JOIN "Product" p ON p.id = v."productId" WHERE v.active AND p.status = 'ACTIVE' AND v.stock <= v."minStock" ORDER BY v.stock ASC LIMIT 10`,
    db.$queryRaw<{ name: string | null; n: bigint; v: string }[]>`
      SELECT s.name, count(*) AS n, coalesce(sum(o.total) FILTER (WHERE o.status IN (${paid})),0) AS v FROM "Order" o JOIN "Customer" c ON c.id = o."customerId" LEFT JOIN "StaffUser" s ON s.id = c."sellerId"
      WHERE o."createdAt" BETWEEN ${per.from} AND ${per.to} AND o.status <> 'CANCELLED' GROUP BY 1 ORDER BY v DESC LIMIT 10`,
    fin
      ? db.$queryRaw<{ revenue: string | null; cost: string | null; covered: bigint; total: bigint }[]>`
          SELECT sum(i.subtotal) FILTER (WHERE v."costPrice" IS NOT NULL) AS revenue, sum(v."costPrice" * i.quantity) AS cost, count(*) FILTER (WHERE v."costPrice" IS NOT NULL) AS covered, count(*) AS total
          FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId" JOIN "Variant" v ON v.id = i."variantId" WHERE o."createdAt" BETWEEN ${per.from} AND ${per.to} AND o.status IN (${paid})`
      : Promise.resolve([]),
    db.order.findMany({ where: { status: { in: ["RECEIVED", "CHECKING", "AWAITING_PAYMENT"] } }, orderBy: { createdAt: "desc" }, take: 6, include: { customer: { select: { storeName: true } } } }),
    db.$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM (SELECT "customerId" FROM "Order" WHERE "createdAt" BETWEEN ${per.from} AND ${per.to} AND status <> 'CANCELLED' GROUP BY 1 HAVING count(*) >= 2) t`,
  ]);

  const count = (s: string[]) => byStatus.filter((b) => s.includes(b.status)).reduce((a, b) => a + b._count, 0);
  const totalOrders = byStatus.reduce((a, b) => a + b._count, 0);
  const paidSum = Number(money[0]?.paid ?? 0);
  const paidN = Number(money[0]?.paid_n ?? 0);
  const maxDay = Math.max(1, ...byDay.map((d) => Number(d.n)));
  const maxHour = Math.max(1, ...byHour.map((h) => Number(h.n)));
  const maxProd = Math.max(1, ...topProducts.map((p) => Number(p.q)));
  const m = margin[0];
  const periods = [["hoje", "Hoje"], ["7d", "7 dias"], ["30d", "30 dias"], ["mes", "Mês"], ["ano", "Ano"]];

  return (
    <div className="stack" style={{ ["--gap" as string]: "20px" }}>
      <div className="admin-head">
        <div><div className="eyebrow">Visão geral</div><h1 style={{ marginTop: 6 }}>{per.label}</h1></div>
        <div className="stack" style={{ ["--gap" as string]: "8px" }}>
          <div className="dept-tabs">{periods.map(([k, l]) => <Link key={k} href={`/painel?p=${k}`} className={per.key === k ? "active" : ""}>{l}</Link>)}</div>
          <form className="row" style={{ gap: 6 }}>
            <input type="hidden" name="p" value="custom" />
            <input className="input" type="date" name="de" defaultValue={sp.de} style={{ minHeight: 36, width: 150 }} aria-label="De" />
            <input className="input" type="date" name="ate" defaultValue={sp.ate} style={{ minHeight: 36, width: 150 }} aria-label="Até" />
            <button className="btn btn-ghost btn-sm">Aplicar</button>
          </form>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi"><span>Pedidos recebidos</span><b>{totalOrders}</b><small>{count(["CANCELLED"])} cancelados</small></div>
        <div className="kpi"><span>Pendentes</span><b>{count(["RECEIVED", "CHECKING", "AWAITING_PAYMENT", "PAID", "SEPARATING", "READY_FOR_PICKUP"])}</b><small>{count(["RECEIVED"])} sem conferência</small></div>
        <div className="kpi"><span>Concluídos</span><b>{count(["PICKED_UP", "COMPLETED"])}</b><small>entregues ou finalizados</small></div>
        <div className="kpi"><span>Lojistas aguardando</span><b>{pendingApproval}</b><small>{newSignups} novos cadastros no período</small></div>
        {fin && <>
          <div className="kpi"><span>Faturamento confirmado</span><b>{brl(paidSum)}</b><small>pagamento confirmado pela equipe</small></div>
          <div className="kpi"><span>Pedidos ainda não pagos</span><b>{brl(Number(money[0]?.unpaid ?? 0))}</b><small>solicitado, não é faturamento</small></div>
          <div className="kpi"><span>Ticket médio</span><b>{paidN ? brl(paidSum / paidN) : "—"}</b><small>dos pedidos pagos</small></div>
          <div className="kpi"><span>Margem bruta estimada</span><b>{m?.revenue && m.cost ? `${(((Number(m.revenue) - Number(m.cost)) / Number(m.revenue)) * 100).toFixed(1)}%` : "—"}</b><small>{m && Number(m.total) ? `custo informado em ${Number(m.covered)} de ${Number(m.total)} itens` : "sem dados de custo"}</small></div>
        </>}
      </div>

      <div className="grid grid-2">
        <section className="card flat">
          <h3>Pedidos por dia</h3>
          {byDay.length ? (<><div className="bars" style={{ marginTop: 12 }}>{byDay.map((d) => <div key={d.d} style={{ height: `${(Number(d.n) / maxDay) * 100}%` }} title={`${d.d}: ${d.n} pedidos · ${brl(d.v)}`} />)}</div><div className="bar-labels">{byDay.map((d) => <span key={d.d}>{d.d}</span>)}</div></>) : <p className="small muted" style={{ marginTop: 12 }}>Nenhum pedido no período.</p>}
        </section>
        <section className="card flat">
          <h3>Pedidos por horário</h3>
          {byHour.length ? (<><div className="bars" style={{ marginTop: 12 }}>{Array.from({ length: 24 }, (_, h) => { const n = Number(byHour.find((x) => x.h === h)?.n ?? 0); return <div key={h} style={{ height: `${(n / maxHour) * 100}%`, opacity: n ? 0.9 : 0.15 }} title={`${h}h: ${n}`} />; })}</div><div className="bar-labels">{Array.from({ length: 24 }, (_, h) => <span key={h}>{h % 3 === 0 ? `${h}h` : ""}</span>)}</div></>) : <p className="small muted" style={{ marginTop: 12 }}>Nenhum pedido no período.</p>}
        </section>
      </div>

      <div className="grid grid-3">
        <section className="card flat">
          <h3 style={{ marginBottom: 14 }}>Mais vendidos</h3>
          {topProducts.length ? topProducts.map((p) => (
            <div className="hbar" key={p.name}><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span><b>{Number(p.q)} un.</b><div className="track"><div style={{ width: `${(Number(p.q) / maxProd) * 100}%` }} /></div></div>
          )) : <p className="small muted">Sem vendas no período.</p>}
        </section>
        <section className="card flat">
          <h3 style={{ marginBottom: 14 }}>Categorias</h3>
          {topCats.length ? topCats.map((c) => <div key={c.name} className="row between small" style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}><span>{c.name}</span><b>{Number(c.q)} un.</b></div>) : <p className="small muted">Sem vendas no período.</p>}
          <h3 style={{ margin: "20px 0 10px" }}>Departamentos</h3>
          {byDept.map((d) => <div key={d.department} className="row between small" style={{ padding: "6px 0" }}><span>{DEPT_SHORT[d.department]}</span><span>{Number(d.n)} pedidos{fin ? ` · ${brl(d.v)}` : ""}</span></div>)}
        </section>
        <section className="card flat">
          <h3 style={{ marginBottom: 14 }}>Clientes mais ativos</h3>
          {topCustomers.length ? topCustomers.map((c) => <Link key={c.id} href={`/painel/lojistas/${c.id}`} className="row between small" style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}><span>{c.store}</span><span>{Number(c.n)}x{fin ? ` · ${brl(c.v)}` : ""}</span></Link>) : <p className="small muted">Sem pedidos no período.</p>}
          <p className="small" style={{ marginTop: 14 }}><b>{Number(recurring[0]?.n ?? 0)}</b> compraram 2+ vezes no período · <b>{Number(inactive[0]?.n ?? 0)}</b> aprovados sem comprar há 60 dias</p>
        </section>
      </div>

      <div className="grid grid-2">
        <section className="card flat">
          <div className="row between" style={{ marginBottom: 10 }}><h3>Aguardando ação</h3><Link className="small" style={{ color: "var(--blue)" }} href="/painel/pedidos?status=abertos">Ver todos</Link></div>
          {recent.length ? recent.map((o) => <Link key={o.id} href={`/painel/pedidos/${o.id}`} className="row between small" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}><span><b>{o.number}</b> · {o.customer.storeName}</span><span className="row" style={{ gap: 8 }}><StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />{brl(o.total)}</span></Link>) : <p className="small muted">Nada pendente.</p>}
        </section>
        <section className="card flat">
          <div className="row between" style={{ marginBottom: 10 }}><h3>Estoque crítico</h3><Link className="small" style={{ color: "var(--blue)" }} href="/painel/produtos?estoque=baixo">Ver todos</Link></div>
          {lowStock.length ? lowStock.map((v) => <Link key={v.sku} href={`/painel/produtos/${v.id}`} className="row between small" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}><span>{v.name} <span className="muted">· {v.sku}</span></span><span className={`badge ${v.stock === 0 ? "bad" : "warn"}`}>{v.stock} / mín. {v.minStock}</span></Link>) : <p className="small muted">Nenhum item abaixo do mínimo.</p>}
        </section>
      </div>

      {sellers.length > 0 && (
        <section className="card flat">
          <h3 style={{ marginBottom: 10 }}>Desempenho por vendedor responsável</h3>
          {sellers.map((s) => <div key={s.name ?? "-"} className="row between small" style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}><span>{s.name ?? "Sem vendedor"}</span><span>{Number(s.n)} pedidos{fin ? ` · ${brl(s.v)} pagos` : ""}</span></div>)}
        </section>
      )}
    </div>
  );
}
