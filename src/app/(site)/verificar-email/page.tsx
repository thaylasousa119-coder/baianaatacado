import Link from "next/link";
import { verifyEmailToken } from "@/lib/customer-auth-actions";

export default async function Verificar({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const ok = t ? await verifyEmailToken(t) : false;
  return (
    <div className="auth-wrap">
      <div className="auth-card card stack fade-up">
        <h1 style={{ fontSize: "1.6rem" }}>{ok ? "E-mail confirmado" : "Link inválido ou expirado"}</h1>
        <p className="muted">{ok ? "Seu cadastro seguiu para aprovação da nossa equipe." : "Entre na sua conta e peça um novo link."}</p>
        <Link href="/conta/status" className="btn btn-primary">Ver meu cadastro</Link>
      </div>
    </div>
  );
}
