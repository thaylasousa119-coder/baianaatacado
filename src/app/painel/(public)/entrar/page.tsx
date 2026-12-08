import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import { StaffLoginForm } from "@/components/StaffLoginForm";
import { currentStaff } from "@/lib/auth";

export const metadata = { title: "Painel", robots: { index: false, follow: false } };

export default async function PainelEntrar({ searchParams }: { searchParams: Promise<{ etapa?: string }> }) {
  const sp = await searchParams;
  if (await currentStaff()) redirect("/painel");
  const pending = sp.etapa === "2fa" ? await currentStaff({ allowPending2fa: true }) : null;
  const step = pending ? "2fa" : "senha";
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--navy)", padding: 16 }}>
      <div className="card fade-up stack" style={{ width: "100%", maxWidth: 400, ["--gap" as string]: "20px" }}>
        <Brand href="/painel/entrar" />
        <div>
          <h1 style={{ fontSize: "1.4rem" }}>{step === "2fa" ? "Verificação em duas etapas" : "Painel administrativo"}</h1>
          <p className="small muted" style={{ marginTop: 6 }}>{step === "2fa" ? `Olá, ${pending!.name.split(" ")[0]}. Digite o código de 6 dígitos.` : "Acesso restrito à equipe Baiana Celular."}</p>
        </div>
        <StaffLoginForm step={step} />
      </div>
    </div>
  );
}
