import { SimpleActionForm } from "@/components/SimpleActionForm";
import { requestResetAction } from "@/lib/customer-auth-actions";

export default function Recuperar() {
  return (
    <div className="auth-wrap">
      <div className="auth-card card stack fade-up" style={{ ["--gap" as string]: "18px" }}>
        <h1 style={{ fontSize: "1.6rem" }}>Recuperar senha</h1>
        <p className="muted">Informe o e-mail do cadastro. Enviaremos um link para criar uma nova senha.</p>
        <SimpleActionForm action={requestResetAction} submit="Enviar link">
          <div className="field"><label htmlFor="email">E-mail</label><input className="input" id="email" name="email" type="email" required /></div>
        </SimpleActionForm>
      </div>
    </div>
  );
}
