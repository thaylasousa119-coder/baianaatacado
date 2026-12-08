import { redirect } from "next/navigation";
import { SignupForm } from "@/components/SignupForm";
import { currentCustomer } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Cadastro de lojista" };

export default async function Cadastro() {
  if (await currentCustomer()) redirect("/conta/status");
  const s = await getSettings();
  return (
    <div className="auth-wrap">
      <div className="auth-card wide card fade-up">
        <div className="eyebrow">Atacado exclusivo</div>
        <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.1rem)", marginTop: 10 }}>Cadastro de lojista</h1>
        <p className="muted" style={{ marginTop: 8, marginBottom: 28 }}>Para lojas, revendedores e assistências técnicas. Depois da aprovação, você vê os preços de atacado e faz seus pedidos.</p>
        <SignupForm requireDocument={s.requireDocument} />
      </div>
    </div>
  );
}
