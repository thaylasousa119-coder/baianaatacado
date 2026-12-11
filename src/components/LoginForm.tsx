"use client";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type FormState } from "@/lib/customer-auth-actions";
import { SubmitButton } from "./SubmitButton";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <form action={action} className="stack" style={{ ["--gap" as string]: "16px" }}>
      {state.error && <div className="alert error" role="alert">{state.error}</div>}
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="field"><label htmlFor="email">E-mail</label><input className="input" id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required /></div>
      <div className="field"><label htmlFor="password">Senha</label><input className="input" id="password" name="password" type="password" autoComplete="current-password" required /></div>
      <SubmitButton className="btn btn-primary btn-block" pendingText="Entrando…">Entrar</SubmitButton>
      <div className="row between small"><Link href="/recuperar-senha" className="muted">Esqueci minha senha</Link><Link href="/cadastro" style={{ color: "var(--blue)", fontWeight: 600 }}>Quero ser lojista</Link></div>
    </form>
  );
}
