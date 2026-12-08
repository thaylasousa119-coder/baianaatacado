import Link from "next/link";
import { brl } from "@/lib/money";
import { IconPhone } from "./icons";

export type CardProduct = {
  slug: string;
  name: string;
  brand: string | null;
  image: string | null;
  isNew?: boolean;
  /** Só preenchido para lojista aprovado. */
  price?: { from: number; original?: number | null; promo: boolean; variants: number } | null;
};

export function ProductCard({ p, href }: { p: CardProduct; href?: string }) {
  const inner = (
    <>
      <div className="media">
        {p.price?.promo ? <span className="tag promo">Oferta</span> : p.isNew ? <span className="tag new">Novo</span> : null}
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
        ) : (
          <div className="placeholder-media"><IconPhone /></div>
        )}
      </div>
      <div className="body">
        {p.brand && <span className="brand">{p.brand}</span>}
        <span className="name">{p.name}</span>
        {p.price && (
          <span className="price">
            {p.price.original ? <s>{brl(p.price.original)}</s> : null}
            {p.price.variants > 1 ? <span className="muted small" style={{ fontWeight: 400 }}>a partir de </span> : null}
            {brl(p.price.from)}
          </span>
        )}
      </div>
    </>
  );
  return href ? <Link href={href} className="product-card">{inner}</Link> : <div className="product-card">{inner}</div>;
}
