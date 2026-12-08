import Link from "next/link";
export default function NotFound() {
  return (
    <div style={{ minHeight: "70vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
      <div><div className="eyebrow">404</div><h1 style={{ fontSize: "2rem", margin: "10px 0" }}>Página não encontrada</h1><Link href="/" className="btn btn-primary">Voltar ao início</Link></div>
    </div>
  );
}
