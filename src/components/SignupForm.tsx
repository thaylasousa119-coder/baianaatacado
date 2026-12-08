"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { signupAction, type FormState } from "@/lib/customer-auth-actions";
import { SubmitButton } from "./SubmitButton";

const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
const digits = (s: string) => s.replace(/\D/g, "");

function maskDoc(v: string) {
  const d = digits(v).slice(0, 14);
  if (d.length <= 11) return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return d.replace(/(\d{2})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1/$2").replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}
function maskPhone(v: string) {
  const d = digits(v).slice(0, 11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}
function maskCep(v: string) {
  return digits(v).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");
}

export function SignupForm({ requireDocument }: { requireDocument: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(signupAction, {});
  const v = state.values ?? {};
  const fe = state.fieldErrors ?? {};
  const [doc, setDoc] = useState(v.document ?? "");
  const [phone, setPhone] = useState(v.whatsapp ?? "");
  const [cep, setCep] = useState(v.cep ?? "");
  const [addr, setAddr] = useState({ street: v.street ?? "", district: v.district ?? "", city: v.city ?? "", state: v.state ?? "RN" });
  const [cepMsg, setCepMsg] = useState("");

  async function lookupCep(value: string) {
    const d = digits(value);
    if (d.length !== 8) return;
    setCepMsg("Buscando endereço…");
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const j = await r.json();
      if (j.erro) { setCepMsg("CEP não encontrado. Preencha o endereço."); return; }
      setAddr({ street: j.logradouro || addr.street, district: j.bairro || addr.district, city: j.localidade || addr.city, state: j.uf || addr.state });
      setCepMsg("");
    } catch {
      setCepMsg("Não foi possível buscar o CEP. Preencha o endereço.");
    }
  }

  const err = (k: string) => (fe[k] ? <span className="hint" style={{ color: "var(--bad)" }}>{fe[k]}</span> : null);
  const inv = (k: string) => (fe[k] ? { "aria-invalid": true as const } : {});

  return (
    <form action={action} className="stack" style={{ ["--gap" as string]: "22px" }} noValidate>
      {state.error && <div className="alert error" role="alert">{state.error}</div>}

      <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack">
        <legend className="eyebrow" style={{ marginBottom: 14 }}>Sua empresa</legend>
        <div className="form-grid two">
          <div className="field"><label htmlFor="responsibleName">Nome completo do responsável</label><input className="input" id="responsibleName" name="responsibleName" autoComplete="name" defaultValue={v.responsibleName} required {...inv("responsibleName")} />{err("responsibleName")}</div>
          <div className="field"><label htmlFor="storeName">Nome da loja ou assistência</label><input className="input" id="storeName" name="storeName" autoComplete="organization" defaultValue={v.storeName} required {...inv("storeName")} />{err("storeName")}</div>
          <div className="field"><label htmlFor="document">CPF ou CNPJ{requireDocument ? "" : " (opcional)"}</label><input className="input" id="document" name="document" inputMode="numeric" value={doc} onChange={(e) => setDoc(maskDoc(e.target.value))} {...inv("document")} />{err("document")}</div>
          <div className="field"><label htmlFor="whatsapp">WhatsApp com DDD</label><input className="input" id="whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} placeholder="(84) 99999-9999" required {...inv("whatsapp")} />{err("whatsapp")}</div>
          <div className="field span-2"><label htmlFor="email">E-mail</label><input className="input" id="email" name="email" type="email" autoComplete="email" defaultValue={v.email} required {...inv("email")} />{err("email")}</div>
        </div>
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack">
        <legend className="eyebrow" style={{ marginBottom: 14 }}>Endereço</legend>
        <div className="form-grid two">
          <div className="field"><label htmlFor="cep">CEP</label><input className="input" id="cep" name="cep" inputMode="numeric" autoComplete="postal-code" value={cep} onChange={(e) => { const m = maskCep(e.target.value); setCep(m); void lookupCep(m); }} required {...inv("cep")} />{cepMsg ? <span className="hint">{cepMsg}</span> : err("cep")}</div>
          <div className="field"><label htmlFor="street">Endereço</label><input className="input" id="street" name="street" autoComplete="address-line1" value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} required {...inv("street")} />{err("street")}</div>
          <div className="field"><label htmlFor="number">Número</label><input className="input" id="number" name="number" defaultValue={v.number} required {...inv("number")} />{err("number")}</div>
          <div className="field"><label htmlFor="complement">Complemento</label><input className="input" id="complement" name="complement" autoComplete="address-line2" defaultValue={v.complement} /></div>
          <div className="field"><label htmlFor="district">Bairro</label><input className="input" id="district" name="district" value={addr.district} onChange={(e) => setAddr({ ...addr, district: e.target.value })} required {...inv("district")} />{err("district")}</div>
          <div className="field"><label htmlFor="city">Cidade</label><input className="input" id="city" name="city" autoComplete="address-level2" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} required {...inv("city")} />{err("city")}</div>
          <div className="field"><label htmlFor="state">Estado</label><select className="select" id="state" name="state" value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })}>{UFS.map((u) => <option key={u}>{u}</option>)}</select>{err("state")}</div>
        </div>
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack">
        <legend className="eyebrow" style={{ marginBottom: 14 }}>Acesso</legend>
        <div className="form-grid two">
          <div className="field"><label htmlFor="password">Senha</label><input className="input" id="password" name="password" type="password" autoComplete="new-password" required {...inv("password")} /><span className="hint">{fe.password ?? "Mínimo de 8 caracteres, com letras e números."}</span></div>
          <div className="field"><label htmlFor="password2">Confirme a senha</label><input className="input" id="password2" name="password2" type="password" autoComplete="new-password" required {...inv("password2")} />{err("password2")}</div>
        </div>
        <label className="check"><input type="checkbox" name="terms" /> <span>Li e aceito os <Link href="/termos" target="_blank" style={{ color: "var(--blue)" }}>termos de uso</Link> e a <Link href="/privacidade" target="_blank" style={{ color: "var(--blue)" }}>política de privacidade</Link>.</span></label>
        {err("terms")}
        <label className="check"><input type="checkbox" name="marketing" /> <span>Quero receber novidades e ofertas da Baiana Celular pelo WhatsApp e e-mail. (Opcional, você pode cancelar quando quiser.)</span></label>
      </fieldset>

      <SubmitButton className="btn btn-primary btn-block" pendingText="Enviando cadastro…">Solicitar cadastro</SubmitButton>
      <p className="small muted" style={{ textAlign: "center" }}>Todo cadastro passa por aprovação da nossa equipe antes de liberar preços e pedidos.</p>
    </form>
  );
}
