import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { Flash } from "@/components/Flash";
import { currentCustomer } from "@/lib/auth";

export const metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ ok?: string; next?: string }> }) {
  const sp = await searchParams;
  const c = await currentCustomer();
  if (c) redirect(c.status === "APPROVED" ? "/catalogo" : "/conta/status");
  return (
    <div className="auth-wrap">
      <div className="auth-card card fade-up stack" style={{ ["--gap" as string]: "20px" }}>
        <div>
          <div className="eyebrow">Área do lojista</div>
          <h1 style={{ fontSize: "1.8rem", marginTop: 10 }}>Entrar</h1>
        </div>
        <Flash sp={sp} />
        <LoginForm next={sp.next} />
      </div>
    </div>
  );
}
