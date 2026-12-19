"use client";
import { useActionState } from "react";
import type { FormState } from "@/lib/customer-auth-actions";
import { SubmitButton } from "./SubmitButton";

/** Formulário genérico com mensagens de erro/sucesso para ações simples. */
export function SimpleActionForm({ action, children, submit, hidden }: { action: (s: FormState, fd: FormData) => Promise<FormState>; children: React.ReactNode; submit: string; hidden?: Record<string, string> }) {
  const [state, run] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={run} className="stack" style={{ ["--gap" as string]: "16px" }}>
      {state.error && <div className="alert error" role="alert">{state.error}</div>}
      {state.ok && <div className="alert success" role="status">{state.ok}</div>}
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <SubmitButton className="btn btn-primary btn-block">{submit}</SubmitButton>
    </form>
  );
}
