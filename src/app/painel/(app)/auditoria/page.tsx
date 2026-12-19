import type { Prisma } from "@prisma/client";
import { requireStaff } from "@/lib/auth";
import { verifyAuditChain } from "@/lib/audit";
import { db } from "@/lib/db";

export default async function Auditoria({ searchParams }: { searchParams: Promise<{ q?: string; acao?: string; verificar?: string }> }) {
  await requireStaff("audit.view");
  const sp = await searchParams;
  const where: Prisma.AuditLogWhereInput = {
    ...(sp.q ? { OR: [{ actorName: { contains: sp.q, mode: "insensitive" } }, { entityId: sp.q }, { reason: { contains: sp.q, mode: "insensitive" } }] } : {}),
    ...(sp.acao ? { action: { startsWith: sp.acao } } : {}),
  };
  const [rows, chain] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { id: "desc" }, take: 200 }),
    sp.verificar ? verifyAuditChain() : Promise.resolve(null),
  ]);
  return (
    <div className="stack" style={{ ["--gap" as string]: "16px" }}>
      <div className="admin-head"><div><div className="eyebrow">Somente leitura</div><h1 style={{ marginTop: 6 }}>Auditoria</h1></div><a href="/painel/auditoria?verificar=1" className="btn btn-ghost btn-sm">Verificar integridade</a></div>
      {chain && (chain.ok ? <div className="alert success">Integridade confirmada: {chain.total} registros, nenhuma alteração detectada.</div> : <div className="alert error">Atenção: a corrente de registros foi quebrada no registro #{chain.brokenAt}. Isso indica alteração direta no banco.</div>)}
      <form className="row">
        <input className="input grow" name="q" defaultValue={sp.q} placeholder="Pessoa, ID ou justificativa" />
        <select className="select" name="acao" defaultValue={sp.acao ?? ""} style={{ width: "auto" }}>
          <option value="">Todas as ações</option><option value="staff.login">Acessos ao painel</option><option value="customer.">Lojistas</option><option value="order.">Pedidos</option><option value="product.price">Preços</option><option value="product.">Produtos</option><option value="staff.">Equipe</option><option value="settings.">Configurações</option>
        </select>
        <button className="btn btn-dark">Filtrar</button>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>#</th><th>Quando</th><th>Quem</th><th>Ação</th><th>Registro</th><th>Detalhes</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id.toString()}>
                <td className="tiny muted">{r.id.toString()}</td>
                <td className="small" style={{ whiteSpace: "nowrap" }}>{r.createdAt.toLocaleString("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "medium" })}</td>
                <td className="small">{r.actorName ?? r.actorType}{r.ip && <div className="tiny muted">{r.ip}</div>}</td>
                <td><code className="small">{r.action}</code></td>
                <td className="tiny">{r.entity}{r.entityId ? ` ${r.entityId.slice(0, 10)}` : ""}</td>
                <td className="tiny" style={{ maxWidth: 360 }}>
                  {r.reason && <div><b>Motivo:</b> {r.reason}</div>}
                  {(r.before || r.after) && <details><summary style={{ cursor: "pointer" }}>antes / depois</summary><pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{JSON.stringify({ antes: r.before, depois: r.after }, null, 1)}</pre></details>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
