import Link from "next/link";

export function Brand({ logoUrl, light = false, href = "/" }: { logoUrl?: string | null; light?: boolean; href?: string }) {
  return (
    <Link href={href} aria-label="Baiana Celular Atacado Digital — início" className="row" style={{ gap: 10 }}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="Baiana Celular" className="logo-img" />
      ) : null}
      <span className={`wordmark${light ? " light" : ""}`}>
        <b>BAIANA CELULAR</b>
        <span>ATACADO DIGITAL</span>
      </span>
    </Link>
  );
}
