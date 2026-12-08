import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { changeOwnPasswordAction, confirmTotpAction, disableTotpAction, startTotpAction } from "@/lib/admin-misc-actions";
import { totpQr } from "@/lib/totp-qr";

export default async function Seguranca({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string; etapa?: string }> }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const setup = sp.etapa === "ativar" && !me.totpEnabled && me.totpSecret;
  const qr = setup ? await totpQr(me.totpSecret!, me.email) : null;
  return (
    <div className="stack" style={{ ["--gap" as string]: "20px", maxWidth: 720 }}>
      <div className="admin-head"><h1>Minha segurança</h1></div>
      <Flash sp={sp} />
      <section className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Verificação em duas etapas</h3>
        {me.totpEnabled ? (
          <>
            <p className="small"><span className="badge ok">Ativa</span> A cada login é pedido o código do seu aplicativo autenticador.</p>
            <form action={disableTotpAction} className="row"><input className="input" name="code" inputMode="numeric" maxLength={6} placeholder="Código atual" style={{ maxWidth: 160 }} /><SubmitButton className="btn btn-danger btn-sm">Desligar 2FA</SubmitButton></form>
          </>
        ) : setup ? (
          <>
            <p className="small">1. Instale um app autenticador (Google Authenticator, Microsoft Authenticator ou 1Password). 2. Escaneie o código. 3. Digite o número de 6 dígitos.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr!} alt="QR code para o autenticador" width={220} height={220} style={{ border: "1px solid var(--line)", borderRadius: 6 }} />
            <p className="tiny muted">Sem câmera? Digite a chave no app: <code>{me.totpSecret}</code></p>
            <form action={confirmTotpAction} className="row"><input className="input" name="code" inputMode="numeric" maxLength={6} placeholder="000000" style={{ maxWidth: 160 }} autoFocus /><SubmitButton className="btn btn-primary btn-sm">Ativar</SubmitButton></form>
          </>
        ) : (
          <>
            <p className="small">Protege sua conta mesmo se alguém descobrir a sua senha. Recomendado para todos, obrigatório na prática para os CEOs.</p>
            <form action={startTotpAction}><SubmitButton className="btn btn-primary btn-sm">Configurar agora</SubmitButton></form>
          </>
        )}
      </section>
      <form action={changeOwnPasswordAction} className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Trocar minha senha</h3>
        <div className="form-grid two">
          <div className="field span-2"><label>Senha atual</label><input className="input" type="password" name="current" autoComplete="current-password" required /></div>
          <div className="field"><label>Nova senha</label><input className="input" type="password" name="password" autoComplete="new-password" required /></div>
          <div className="field"><label>Confirme</label><input className="input" type="password" name="password2" autoComplete="new-password" required /></div>
        </div>
        <p className="tiny muted">Ao trocar, todas as suas sessões são encerradas e você entra de novo.</p>
        <SubmitButton className="btn btn-dark">Trocar senha</SubmitButton>
      </form>
    </div>
  );
}
