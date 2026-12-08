import { redirect } from "next/navigation";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { currentCustomer } from "@/lib/auth";
import { changePasswordAction, updateAccountAction } from "@/lib/account-actions";
import { logoutAction } from "@/lib/customer-auth-actions";
import { formatDocument, formatPhone, UFS } from "@/lib/br";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Minha conta" };
export const dynamic = "force-dynamic";

export default async function Conta({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const c = await currentCustomer();
  if (!c) redirect("/entrar");
  if (c.status !== "APPROVED") redirect("/conta/status");
  const sp = await searchParams;
  const s = await getSettings();
  return (
    <div className="container stack" style={{ paddingTop: 28, paddingBottom: 72, maxWidth: 860, ["--gap" as string]: "20px" }}>
      <div className="row between">
        <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>Minha conta</h1>
        <form action={logoutAction}><button className="btn btn-ghost btn-sm">Sair</button></form>
      </div>
      <Flash sp={sp} />
      <form action={updateAccountAction} className="card stack" style={{ ["--gap" as string]: "16px" }}>
        <h3>Dados cadastrais</h3>
        <p className="small muted">E-mail: {c.email}{c.document ? ` · CPF/CNPJ: ${formatDocument(c.document)}` : ""}. Para alterar estes, fale com o atendimento.</p>
        <div className="form-grid two">
          <div className="field"><label>Nome do responsável</label><input className="input" name="responsibleName" defaultValue={c.responsibleName} required /></div>
          <div className="field"><label>Loja / assistência</label><input className="input" name="storeName" defaultValue={c.storeName} required /></div>
          <div className="field"><label>WhatsApp</label><input className="input" name="whatsapp" defaultValue={formatPhone(c.whatsapp)} required /></div>
          <div className="field"><label>CEP</label><input className="input" name="cep" defaultValue={c.cep} required /></div>
          <div className="field"><label>Endereço</label><input className="input" name="street" defaultValue={c.street} required /></div>
          <div className="field"><label>Número</label><input className="input" name="number" defaultValue={c.number} required /></div>
          <div className="field"><label>Complemento</label><input className="input" name="complement" defaultValue={c.complement ?? ""} /></div>
          <div className="field"><label>Bairro</label><input className="input" name="district" defaultValue={c.district} required /></div>
          <div className="field"><label>Cidade</label><input className="input" name="city" defaultValue={c.city} required /></div>
          <div className="field"><label>Estado</label><select className="select" name="state" defaultValue={c.state}>{UFS.map((u) => <option key={u}>{u}</option>)}</select></div>
        </div>
        <label className="check"><input type="checkbox" name="marketing" defaultChecked={c.marketingConsent} /> <span>Aceito receber novidades e ofertas.</span></label>
        <SubmitButton>Salvar dados</SubmitButton>
      </form>
      <form action={changePasswordAction} className="card stack" style={{ ["--gap" as string]: "16px" }}>
        <h3>Alterar senha</h3>
        <div className="form-grid two">
          <div className="field span-2"><label>Senha atual</label><input className="input" type="password" name="current" autoComplete="current-password" required /></div>
          <div className="field"><label>Nova senha</label><input className="input" type="password" name="password" autoComplete="new-password" required /></div>
          <div className="field"><label>Confirme</label><input className="input" type="password" name="password2" autoComplete="new-password" required /></div>
        </div>
        <SubmitButton className="btn btn-dark">Alterar senha</SubmitButton>
      </form>
      <div className="card flat small">
        <b>Retirada na loja:</b> {s.storeName} · {s.address} · {s.district}, {s.city} · {s.reference}
      </div>
    </div>
  );
}
