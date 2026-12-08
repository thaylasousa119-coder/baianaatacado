import Link from "next/link";
import { redirect } from "next/navigation";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { currentCustomer } from "@/lib/auth";
import { logoutAction, resendVerificationAction } from "@/lib/customer-auth-actions";
import { CUSTOMER_STATUS_LABEL } from "@/lib/labels";
import { emailConfigured } from "@/lib/mailer";
import { getSettings } from "@/lib/settings";
import { formatPhone } from "@/lib/br";

export default async function Status({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string; novo?: string }> }) {
  const sp = await searchParams;
  const c = await currentCustomer();
  if (!c) redirect("/entrar");
  if (c.status === "APPROVED") redirect("/catalogo");
  const s = await getSettings();
  const msg: Record<string, string> = {
    PENDING_VERIFICATION: "Enviamos um link para o seu e-mail. Confirme para seguir para a aprovação.",
    PENDING_APPROVAL: "Recebemos seu cadastro. Nossa equipe está conferindo os dados e avisaremos você assim que o acesso for liberado.",
    REJECTED: "Não foi possível aprovar o seu cadastro." + (c.statusReason ? ` Motivo: ${c.statusReason}` : ""),
    BLOCKED: "Seu acesso está bloqueado. Fale com a Baiana Celular.",
    INACTIVE: "Seu cadastro está inativo. Fale com o atendimento para reativar.",
  };
  return (
    <div className="auth-wrap">
      <div className="auth-card card fade-up stack" style={{ ["--gap" as string]: "18px" }}>
        {sp.novo && <div className="alert success">Cadastro enviado com sucesso.</div>}
        <Flash sp={sp} />
        <div className="eyebrow">Olá, {c.responsibleName.split(" ")[0]}</div>
        <h1 style={{ fontSize: "1.7rem" }}>{CUSTOMER_STATUS_LABEL[c.status]}</h1>
        <p className="muted">{msg[c.status]}</p>
        {c.status === "PENDING_VERIFICATION" && emailConfigured() && (
          <form action={resendVerificationAction}><SubmitButton className="btn btn-ghost btn-block">Reenviar e-mail de confirmação</SubmitButton></form>
        )}
        <a className="btn btn-whatsapp btn-block" href={`https://wa.me/55${s.whatsappAcessorios}?text=${encodeURIComponent(`Olá! Fiz o cadastro no atacado da Baiana como ${c.storeName} e gostaria de agilizar a aprovação.`)}`} target="_blank" rel="noopener">
          Falar com o atendimento · {formatPhone(s.whatsappAcessorios)}
        </a>
        <div className="row between small">
          <Link href="/" className="muted">Voltar ao início</Link>
          <form action={logoutAction}><button className="btn btn-sm btn-ghost">Sair</button></form>
        </div>
      </div>
    </div>
  );
}
