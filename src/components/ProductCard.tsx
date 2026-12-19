"use client";
import Link from "next/link";
import { useState } from "react";
import { Lightbox } from "./Lightbox";
import { IconPhone } from "./icons";

export type CardProduct = {
  slug: string;
  name: string;
  brand: string | null;
  images: string[];
  isNew?: boolean;
  colors?: { shown: { name: string; hex: string }[]; total: number };
  /** Só preenchido para lojista aprovado. */
  price?: { from: number; original?: number | null; promo: boolean; variants: number } | null;
};

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Cartão de produto pensado para quem tem pressa: foto grande, nome e preço.
 * Tocar na foto abre todas as fotos; tocar no nome abre o produto para comprar.
 */
export function ProductCard({ p, href }: { p: CardProduct; href?: string }) {
  const [open, setOpen] = useState(false);
  const [first, second] = p.images;
  const body = (
    <div className="body">
      {p.brand && <span className="brand">{p.brand}</span>}
      <span className="name">{p.name}</span>
      {p.colors && (
        <span className="card-swatches" title={p.colors.shown.map((c) => c.name).join(", ")}>
          {p.colors.shown.map((c) => <i key={c.name} style={{ background: c.hex }} />)}
          {p.colors.total > p.colors.shown.length && <em>+{p.colors.total - p.colors.shown.length} cores</em>}
        </span>
      )}
      {p.price && (
        <span className="price">
          {p.price.original ? <s>{brl(p.price.original)}</s> : null}
          {p.price.variants > 1 && p.price.from !== 0 ? <span className="from">a partir de </span> : null}
          {p.price.from === 0 ? "Preço sob consulta" : brl(p.price.from)}
        </span>
      )}
    </div>
  );
  return (
    <div className="product-card">
      <button type="button" className="media" onClick={() => first && setOpen(true)} aria-label={first ? `Ver fotos de ${p.name}` : p.name} disabled={!first}>
        {p.price?.promo ? <span className="tag promo">Oferta</span> : p.isNew ? <span className="tag new">Novo</span> : null}
        {first ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={first} alt={p.name} loading="lazy" decoding="async" className="img-a" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {second && <img src={second} alt="" loading="lazy" decoding="async" className="img-b" />}
            {p.images.length > 1 && <span className="count">{p.images.length} fotos</span>}
          </>
        ) : (
          <span className="placeholder-media"><IconPhone /></span>
        )}
      </button>
      {href ? <Link href={href} className="body-link">{body}</Link> : body}
      {open && <Lightbox images={p.images} name={p.name} onClose={() => setOpen(false)} />}
    </div>
  );
}
