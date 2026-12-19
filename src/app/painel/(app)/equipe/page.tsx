import Link from "next/link";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { staffCreateAction } from "@/lib/admin-misc-actions";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/permissions";

export default async function Equipe({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const me = await requireStaff("staff.manage");
  const sp = await searchParams;
  const staff = await db.staffUser.findMany({ orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }], include: { _count: { select: { customersAssigned: true } } } });
  return (
    <div className="stack" style={{ ["--gap" as string]: "20px", maxWidth: 1000 }}>
      <div className="admin-head"><div><div className="eyebrow">Acessos</div><h1 style={{ marginTop: 6 }}>Equipe</h1></div></div>
      <Flash sp={sp} />
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>2FA</th><th className="num">Clientes</th><th>Último acesso</th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} style={!s.active ? { opacity: 0.5 } : undefined}>
                <td><Link href={`/painel/equipe/${s.id}`} style={{ color: "var(--blue)", fontWeight: 600 }}>{s.name}</Link>{!s.active && <span className="badge" style={{ marginLeft: 6 }}>Desativado</span>}</td>
                <td className="small">{s.email}</td>
                <td>{ROLE_LABEL[s.role]}</td>
                <td>{s.totpEnabled ? <span className="badge ok">Ativo</span> : <span className="badge warn">Desligado</span>}</td>
                <td className="num">{s._count.customersAssigned}</td>
                <td className="small">{s.lastLoginAt?.toLocaleString("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" }) ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form action={staffCreateAction} className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Adicionar pessoa</h3>
        <div className="form-grid two">
          <div className="field"><label>Nome</label><input className="input" name="name" required /></div>
          <div className="field"><label>E-mail</label><input className="input" type="email" name="email" required /></div>
          <div className="field"><label>Papel</label><select className="select" name="role" defaultValue="SELLER"><option value="SELLER">Vendedor</option><option value="MANAGER">CEO / Gestão</option>{me.role === "MASTER" && <option value="MASTER">Master</option>}</select></div>
          <div className="field"><label>Senha provisória</label><input className="input" name="password" required autoComplete="new-password" /><span className="hint">10+ caracteres com letras e números. A pessoa troca depois.</span></div>
        </div>
        <p className="small muted">Vendedor, por padrão: vê lojistas, cadastra e aprova lojistas, vê pedidos e cancela com justificativa, vê produtos. Não edita preço, produto, nem vê custo. Ajuste os acessos individualmente depois de criar.</p>
        <SubmitButton>Criar conta</SubmitButton>
      </form>
    </div>
  );
}
