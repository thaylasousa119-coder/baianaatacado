"use client";
import { useActionState } from "react";
import { staff2faAction, staffLoginAction } from "@/lib/staff-auth-actions";
import type { FormState } from "@/lib/customer-auth-actions";
import { SubmitButton } from "./SubmitButton";

export function StaffLoginForm({ step }: { step: "senha" | "2fa" }) {
  const [state, action] = useActionState<FormState, FormData>(step === "2fa" ? staff2faAction : staffLoginAction, {});
  return (
    <form action={action} className="stack" style={{ ["--gap" as string]: "16px" }}>
      {state.error && <div className="alert error" role="alert">{state.error}</div>}
      {step === "2fa" ? (
        <div className="field"><label htmlFor="code">Código do aplicativo autenticador</label><input className="input" id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus required style={{ letterSpacing: "0.4em", textAlign: "center", fontSize: 22 }} /></div>
      ) : (
        <>
          <div className="field"><label htmlFor="email">E-mail</label><input className="input" id="email" name="email" type="email" autoComplete="username" defaultValue={state.values?.email} required /></div>
          <div className="field"><label htmlFor="password">Senha</label><input className="input" id="password" name="password" type="password" autoComplete="current-password" required /></div>
        </>
      )}
      <SubmitButton className="btn btn-dark btn-block" pendingText="Verificando…">{step === "2fa" ? "Confirmar" : "Entrar"}</SubmitButton>
    </form>
  );
}
