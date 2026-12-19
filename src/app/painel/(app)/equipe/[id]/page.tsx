import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { staffStateAction, staffUpdateAction } from "@/lib/admin-misc-actions";
import { db } from "@/lib/db";
import { PERMISSIONS, ROLE_LABEL, effectivePermissions } from "@/lib/permissions";

export default async function Membro({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const me = await requireStaff("staff.manage");
  const { id } = await params;
  const sp = await searchParams;
  const u = await db.staffUser.findUnique({ where: { id } });
  if (!u) notFound();
  const perms = effectivePermissions(u);
  const locked = u.role === "MASTER" && me.role !== "MASTER";
  return (
    <div className="stack" style={{ ["--gap" as string]: "20px", maxWidth: 900 }}>
      <div className="admin-head"><div><Link href="/painel/equipe" className="small muted">← Equipe</Link><h1 style={{ marginTop: 6 }}>{u.name}</h1><p className="small muted">{u.email} · {ROLE_LABEL[u.role]} · 2FA {u.totpEnabled ? "ativo" : "desligado"}</p></div></div>
      <Flash sp={sp} />
      {locked ? <div className="alert info">Somente a conta Master pode alterar uma conta Master.</div> : (
        <>
          <form action={staffUpdateAction} className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
            <input type="hidden" name="id" value={u.id} />
            <div className="form-grid two">
              <div className="field"><label>Nome</label><input className="input" name="name" defaultValue={u.name} /></div>
              <div className="field"><label>Papel</label><select className="select" name="role" defaultValue={u.role} disabled={u.id === me.id}><option value="SELLER">Vendedor</option><option value="MANAGER">CEO / Gestão</option>{me.role === "MASTER" && <option value="MASTER">Master</option>}</select>{u.id === me.id && <input type="hidden" name="role" value={u.role} />}</div>
            </div>
            <h3>Acessos</h3>
            {u.role === "MASTER" ? <p className="small muted">A conta Master sempre tem acesso integral.</p> : (
              <div className="grid grid-2" style={{ gap: 8 }}>
                {Object.entries(PERMISSIONS).map(([k, label]) => (
                  <label key={k} className="check"><input type="checkbox" name="perm" value={k} defaultChecked={perms.has(k as keyof typeof PERMISSIONS)} /> <span>{label}</span></label>
                ))}
              </div>
            )}
            <p className="tiny muted">Ao mudar o papel, os acessos marcados aqui são aplicados em cima do novo papel.</p>
            <SubmitButton>Salvar acessos</SubmitButton>
          </form>
          {u.id !== me.id && (
            <div className="card flat stack" style={{ ["--gap" as string]: "12px" }}>
              <h3>Conta</h3>
              <form action={staffStateAction} className="row">
                <input type="hidden" name="id" value={u.id} />
                <input className="input" name="password" placeholder="Nova senha provisória" autoComplete="new-password" style={{ maxWidth: 260 }} />
                <SubmitButton className="btn btn-ghost btn-sm" name="op" value="password">Redefinir senha</SubmitButton>
              </form>
              <form action={staffStateAction} className="row">
                <input type="hidden" name="id" value={u.id} />
                <SubmitButton className="btn btn-ghost btn-sm" name="op" value="logout">Encerrar sessões</SubmitButton>
                {me.role === "MASTER" && u.totpEnabled && <SubmitButton className="btn btn-ghost btn-sm" name="op" value="reset2fa" confirm="Desligar o 2FA desta pessoa? Use só se ela perdeu o celular.">Desligar 2FA</SubmitButton>}
                {u.active ? <SubmitButton className="btn btn-danger btn-sm" name="op" value="deactivate" confirm="Desativar esta conta? A pessoa perde o acesso na hora.">Desativar conta</SubmitButton> : <SubmitButton className="btn btn-primary btn-sm" name="op" value="activate">Reativar conta</SubmitButton>}
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}
