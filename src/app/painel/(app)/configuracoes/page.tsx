import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { settingsAction } from "@/lib/admin-misc-actions";
import { formatPhone } from "@/lib/br";
import { emailConfigured } from "@/lib/mailer";
import { whatsappApiConfigured } from "@/lib/notify";
import { getSettings } from "@/lib/settings";

export default async function Configuracoes({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff("settings.manage");
  const sp = await searchParams;
  const s = await getSettings();
  const F = ({ name, label, value, hint, area }: { name: string; label: string; value: string; hint?: string; area?: boolean }) => (
    <div className={`field${area ? " span-2" : ""}`}><label htmlFor={name}>{label}</label>{area ? <textarea className="textarea" id={name} name={name} defaultValue={value} /> : <input className="input" id={name} name={name} defaultValue={value} />}{hint && <span className="hint">{hint}</span>}</div>
  );
  return (
    <form action={settingsAction} className="stack" style={{ ["--gap" as string]: "20px", maxWidth: 960 }}>
      <div className="admin-head"><h1>Configurações</h1><SubmitButton>Salvar tudo</SubmitButton></div>
      <Flash sp={sp} />
      <section className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Marca</h3>
        <div className="row">
          {s.logoUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.logoUrl} alt="Logo" style={{ height: 48 }} /> : <span className="small muted">Sem logo enviada: o site usa o nome em texto.</span>}
        </div>
        <div className="form-grid two">
          <div className="field"><label>Logo oficial (PNG com fundo transparente, ou WebP)</label><input className="input" type="file" name="logo" accept="image/png,image/webp,image/jpeg" /></div>
          {s.logoUrl && <label className="check" style={{ alignSelf: "end" }}><input type="checkbox" name="removeLogo" /> <span>Remover logo</span></label>}
        </div>
        <div className="form-grid two">
          <F name="heroHeadline" label="Título da página inicial" value={s.heroHeadline} />
          <F name="heroText" label="Texto da página inicial" value={s.heroText} />
          <F name="aboutText" label="Nossa história" value={s.aboutText} area />
        </div>
        <div className="form-grid two">
          {([["deptImageAcessorios", "Foto do bloco Acessórios (página inicial)"], ["deptImagePecas", "Foto do bloco Peças e ferramentas (página inicial)"]] as const).map(([k, label]) => (
            <div key={k} className="field">
              <label>{label}</label>
              {s[k] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={s[k]!} alt="" style={{ height: 90, width: 160, objectFit: "cover", borderRadius: 8 }} /> : <span className="hint">Sem foto: o bloco usa a ilustração padrão.</span>}
              <input className="input" type="file" name={k} accept="image/png,image/webp,image/jpeg" />
              {s[k] && <label className="check"><input type="checkbox" name={`remove_${k}`} /> <span>Remover foto</span></label>}
              <span className="hint">Opcional. Ideal: foto vertical ou quadrada, pelo menos 1200 px.</span>
            </div>
          ))}
        </div>
      </section>
      <section className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Loja e atendimento</h3>
        <div className="form-grid two">
          <F name="storeName" label="Nome da loja" value={s.storeName} />
          <F name="address" label="Endereço" value={s.address} />
          <F name="district" label="Bairro" value={s.district} />
          <F name="city" label="Cidade" value={s.city} />
          <F name="reference" label="Ponto de referência" value={s.reference} />
          <F name="hours" label="Horário de funcionamento" value={s.hours} hint="Deixe vazio para não exibir." />
          <F name="mapsUrl" label="Link do mapa" value={s.mapsUrl} />
          <F name="instagram" label="Instagram" value={s.instagram} />
          <F name="whatsappAcessorios" label="WhatsApp · Acessórios" value={formatPhone(s.whatsappAcessorios)} />
          <F name="whatsappPecas" label="WhatsApp · Peças e maquinários" value={formatPhone(s.whatsappPecas)} />
          <F name="pickupInfo" label="Texto sobre retirada" value={s.pickupInfo} area />
          <F name="shippingInfo" label="Texto sobre envio" value={s.shippingInfo} area />
        </div>
      </section>
      <section className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Regras comerciais</h3>
        <label className="check"><input type="checkbox" name="requireDocument" defaultChecked={s.requireDocument} /> <span>Exigir CPF ou CNPJ no cadastro</span></label>
        <div className="form-grid two"><F name="minOrderValue" label="Valor mínimo por pedido (R$)" value={s.minOrderValue ? String(s.minOrderValue).replace(".", ",") : ""} hint="Vazio = sem mínimo." /></div>
      </section>
      <section className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Notificações da administração</h3>
        <p className="small">E-mail: {emailConfigured() ? <span className="badge ok">configurado</span> : <span className="badge warn">não configurado no servidor</span>} · WhatsApp API: {whatsappApiConfigured() ? <span className="badge ok">configurada</span> : <span className="badge warn">não configurada</span>}</p>
        <p className="tiny muted">As notificações sempre aparecem no painel. E-mail e WhatsApp só são enviados quando o serviço estiver configurado no servidor; o sistema não finge envio.</p>
        <div className="form-grid two">
          <F name="notifyEmails" label="E-mails que recebem alertas" value={s.notifyEmails.join("\n")} area hint="Um por linha." />
          <F name="notifyWhatsapps" label="WhatsApps que recebem alertas" value={s.notifyWhatsapps.map(formatPhone).join("\n")} area hint="Um por linha. Exige WhatsApp Business API." />
        </div>
      </section>
      <section className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Segurança de login</h3>
        <div className="form-grid two">
          <F name="loginMaxAttempts" label="Tentativas antes de bloquear" value={String(s.loginMaxAttempts)} />
          <F name="loginLockMinutes" label="Minutos de bloqueio" value={String(s.loginLockMinutes)} />
        </div>
      </section>
      <SubmitButton>Salvar tudo</SubmitButton>
    </form>
  );
}
