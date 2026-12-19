import { SimpleActionForm } from "@/components/SimpleActionForm";
import { resetPasswordAction } from "@/lib/customer-auth-actions";

export default async function Redefinir({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <div className="auth-wrap">
      <div className="auth-card card stack fade-up" style={{ ["--gap" as string]: "18px" }}>
        <h1 style={{ fontSize: "1.6rem" }}>Nova senha</h1>
        <SimpleActionForm action={resetPasswordAction} submit="Salvar nova senha" hidden={{ t: t ?? "" }}>
          <div className="field"><label htmlFor="password">Nova senha</label><input className="input" id="password" name="password" type="password" autoComplete="new-password" required /></div>
          <div className="field"><label htmlFor="password2">Confirme</label><input className="input" id="password2" name="password2" type="password" autoComplete="new-password" required /></div>
        </SimpleActionForm>
      </div>
    </div>
  );
}
