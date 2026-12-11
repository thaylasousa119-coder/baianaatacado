/** Mostra mensagens vindas da URL (?ok=... ou ?erro=...) depois de uma ação. */
export function Flash({ sp }: { sp: { ok?: string; erro?: string } }) {
  if (sp.erro) return <div className="alert error" role="alert">{sp.erro}</div>;
  if (sp.ok) return <div className="alert success" role="status">{sp.ok}</div>;
  return null;
}
