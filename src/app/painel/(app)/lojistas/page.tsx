import Link from "next/link";
import type { CustomerStatus, Prisma } from "@prisma/client";
import { StatusBadge } from "@/components/StatusBadge";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { CUSTOMER_STATUS_LABEL } from "@/lib/labels";
import { formatPhone } from "@/lib/br";
import { onlyDigits } from "@/lib/text";

const TABS: [string, string, CustomerStatus[] | null][] = [
  ["pendentes", "Aguardando", ["PENDING_APPROVAL", "PENDING_VERIFICATION"]],
  ["aprovados", "Aprovados", ["APPROVED"]],
  ["bloqueados", "Bloqueados", ["BLOCKED"]],
  ["reprovados", "Reprovados", ["REJECTED"]],
  ["inativos", "Inativos", ["INACTIVE"]],
  ["todos", "Todos", null],
];

export default async function Lojistas({ searchParams }: { searchParams: Promise<{ t?: string; q?: string }> }) {
  const me = await requireStaff("customers.view");
  const sp = await searchParams;
  const tab = TABS.find((t) => t[0] === sp.t) ?? TABS[0];
  const q = sp.q?.trim();
  const where: Prisma.CustomerWhereInput = {
    ...(tab[2] ? { status: { in: tab[2] } } : {}),
    ...(q ? { OR: [{ storeName: { contains: q, mode: "insensitive" } }, { responsibleName: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, ...(onlyDigits(q) ? [{ whatsapp: { contains: onlyDigits(q) } }, { document: { contains: onlyDigits(q) } }] : [])] } : {}),
  };
  const [rows, counts] = await Promise.all([
    db.customer.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { seller: { select: { name: true } }, _count: { select: { orders: true } } } }),
    db.customer.groupBy({ by: ["status"], _count: true }),
  ]);
  const n = (s: CustomerStatus[] | null) => counts.filter((c) => !s || s.includes(c.status)).reduce((a, c) => a + c._count, 0);
  return (
    <div>
      <div className="admin-head">
        <div><div className="eyebrow">CRM</div><h1 style={{ marginTop: 6 }}>Lojistas</h1></div>
        {me.perms.has("customers.create") && <Link href="/painel/lojistas/novo" className="btn btn-primary btn-sm">Cadastrar lojista</Link>}
      </div>
      <div className="tabs-line">{TABS.map(([k, l, s]) => <Link key={k} href={`/painel/lojistas?t=${k}`} className={tab[0] === k ? "active" : ""}>{l} ({n(s)})</Link>)}</div>
      <form className="search-bar" style={{ marginBottom: 16 }}><input type="hidden" name="t" value={tab[0]} /><input className="input" name="q" defaultValue={q} placeholder="Buscar por loja, nome, e-mail, WhatsApp ou CPF/CNPJ" /><button className="btn btn-dark">Buscar</button></form>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Loja</th><th>Responsável</th><th>Cidade</th><th>WhatsApp</th><th>Status</th><th>Vendedor</th><th className="num">Pedidos</th><th>Cadastro</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/painel/lojistas/${c.id}`} style={{ color: "var(--blue)", fontWeight: 600 }}>{c.storeName}</Link>{!c.emailVerifiedAt && <div className="tiny muted">e-mail não verificado</div>}</td>
                <td>{c.responsibleName}</td>
                <td>{c.city}/{c.state}</td>
                <td>{formatPhone(c.whatsapp)}</td>
                <td><StatusBadge status={c.status} label={CUSTOMER_STATUS_LABEL[c.status]} /></td>
                <td className="small">{c.seller?.name ?? "—"}</td>
                <td className="num">{c._count.orders}</td>
                <td className="small">{c.createdAt.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="muted" style={{ textAlign: "center", padding: 32 }}>Nenhum lojista aqui.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
