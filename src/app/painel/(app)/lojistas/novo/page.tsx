import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { staffCreateCustomerAction } from "@/lib/admin-customer-actions";
import { UFS } from "@/lib/br";

export default async function NovoLojista({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  await requireStaff("customers.create");
  const sp = await searchParams;
  const f = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="field"><label htmlFor={name}>{label}</label><input className="input" id={name} name={name} {...props} /></div>
  );
  return (
    <div style={{ maxWidth: 860 }}>
      <div className="admin-head"><h1>Cadastrar lojista</h1></div>
      <Flash sp={sp} />
      <form action={staffCreateCustomerAction} className="card stack" style={{ ["--gap" as string]: "16px", marginTop: 12 }}>
        <div className="form-grid two">
          {f("responsibleName", "Nome do responsável", { required: true })}
          {f("storeName", "Loja / assistência", { required: true })}
          {f("email", "E-mail", { type: "email", required: true })}
          {f("whatsapp", "WhatsApp com DDD", { required: true, inputMode: "tel" })}
          {f("document", "CPF ou CNPJ", { inputMode: "numeric" })}
          {f("cep", "CEP", { required: true, inputMode: "numeric" })}
          {f("street", "Endereço", { required: true })}
          {f("number", "Número", { required: true })}
          {f("complement", "Complemento")}
          {f("district", "Bairro", { required: true })}
          {f("city", "Cidade", { required: true, defaultValue: "Mossoró" })}
          <div className="field"><label htmlFor="state">Estado</label><select className="select" id="state" name="state" defaultValue="RN">{UFS.map((u) => <option key={u}>{u}</option>)}</select></div>
          {f("password", "Senha provisória (letras e números, 8+)", { required: true, autoComplete: "new-password" })}
        </div>
        <p className="small muted">O cadastro entra como “Aguardando aprovação”. O lojista só vê preços depois de aprovado.</p>
        <SubmitButton>Cadastrar</SubmitButton>
      </form>
    </div>
  );
}
