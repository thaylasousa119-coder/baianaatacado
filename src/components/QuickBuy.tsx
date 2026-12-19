"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { addManyToCart } from "@/lib/cart-actions";

export type QuickRow = {
  variantId: string;
  productName: string;
  productSlug: string;
  sku: string;
  model: string | null;
  color: string | null;
  price: number;
  originalPrice: number | null;
  stock: number;
  minQty: number;
  tiers: { minQty: number; price: number }[];
};

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const brlUn = (n: number) => (n === 0 ? "Sob consulta" : brl(n));

/**
 * Compra rápida: o lojista digita quantidades em várias linhas (modelos, cores) e adiciona tudo de uma vez.
 * Agrupado por produto. Também usado na página do produto para escolher várias variações juntas.
 */
export function QuickBuy({ rows, grouped = true, showProduct = true }: { rows: QuickRow[]; grouped?: boolean; showProduct?: boolean }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const selected = useMemo(() => rows.filter((r) => (qty[r.variantId] ?? 0) > 0), [rows, qty]);
  const total = selected.reduce((acc, r) => acc + priceFor(r, qty[r.variantId]) * qty[r.variantId], 0);
  const units = selected.reduce((a, r) => a + qty[r.variantId], 0);

  function priceFor(r: QuickRow, q: number) {
    const tier = [...r.tiers].sort((a, b) => b.minQty - a.minQty).find((t) => q >= t.minQty);
    return tier && tier.price < r.price ? tier.price : r.price;
  }

  function set(id: string, v: string, max: number) {
    const n = Math.max(0, Math.min(max, Math.floor(Number(v.replace(/\D/g, "")) || 0)));
    setQty((s) => ({ ...s, [id]: n }));
  }

  function submit() {
    setMsg(null);
    start(async () => {
      const r = await addManyToCart(selected.map((s) => ({ variantId: s.variantId, qty: qty[s.variantId] })));
      setMsg({ ok: r.ok, text: r.message });
      if (r.ok) setQty({});
    });
  }

  const groups: [string, QuickRow[]][] = grouped
    ? Object.entries(rows.reduce<Record<string, QuickRow[]>>((acc, r) => ((acc[r.productName] ??= []).push(r), acc), {}))
    : [["", rows]];

  return (
    <div>
      <table className="quick-table">
        <thead>
          <tr>
            {showProduct && !grouped && <th>Produto</th>}
            <th>Modelo / cor</th><th>SKU</th><th className="num">Preço</th><th className="num">Estoque</th><th style={{ textAlign: "center" }}>Qtd.</th>
          </tr>
        </thead>
        <tbody>
          {groups.map(([name, rs]) => (
            <Group key={name || "all"} name={grouped && showProduct ? name : ""} slug={rs[0]?.productSlug}>
              {rs.map((r) => {
                const out = r.stock <= 0;
                return (
                  <tr key={r.variantId} style={out ? { opacity: 0.45 } : undefined}>
                    {showProduct && !grouped && <td>{r.productName}</td>}
                    <td><b style={{ fontWeight: 600 }}>{[r.model, r.color].filter(Boolean).join(" · ") || "Único"}</b>{r.minQty > 1 && <div className="tiny muted">mín. {r.minQty} un.</div>}{r.tiers.length > 0 && <div className="tiny" style={{ color: "var(--blue)" }}>{r.tiers.map((t) => `${t.minQty}+ ${brl(t.price)}`).join(" · ")}</div>}</td>
                    <td className="tiny muted">{r.sku}</td>
                    <td className="num">{r.originalPrice ? <s className="tiny muted" style={{ marginRight: 6 }}>{brl(r.originalPrice)}</s> : null}<b>{brlUn(r.price)}</b></td>
                    <td className="num small">{out ? <span className="badge bad">Esgotado</span> : r.stock < 10 ? <span className="badge warn">{r.stock}</span> : <span className="muted">{r.stock}</span>}</td>
                    <td className="q" style={{ textAlign: "center" }}>
                      <input
                        className="input qty-input"
                        inputMode="numeric"
                        aria-label={`Quantidade ${r.productName} ${r.model ?? ""} ${r.color ?? ""}`}
                        value={qty[r.variantId] ? String(qty[r.variantId]) : ""}
                        placeholder="0"
                        disabled={out}
                        onChange={(e) => set(r.variantId, e.target.value, r.stock)}
                      />
                    </td>
                  </tr>
                );
              })}
            </Group>
          ))}
        </tbody>
      </table>
      {msg && <div className={`alert ${msg.ok ? "success" : "error"}`} style={{ marginTop: 12 }}>{msg.text} {msg.ok && <Link href="/carrinho" style={{ fontWeight: 700, textDecoration: "underline" }}>Ver carrinho</Link>}</div>}
      <div className="quick-bar" aria-live="polite">
        <div className="small">
          {selected.length ? <><b>{units}</b> un. em <b>{selected.length}</b> {selected.length === 1 ? "item" : "itens"} · <b>{brl(total)}</b></> : <span style={{ opacity: .75 }}>Digite as quantidades e adicione tudo de uma vez</span>}
        </div>
        <button className="btn btn-primary btn-sm" disabled={!selected.length || pending} onClick={submit}>{pending ? "Adicionando…" : "Adicionar ao carrinho"}</button>
      </div>
    </div>
  );
}

function Group({ name, slug, children }: { name: string; slug?: string; children: React.ReactNode }) {
  return (
    <>
      {name && (
        <tr className="group"><td colSpan={6}><Link href={`/produto/${slug}`}>{name}</Link></td></tr>
      )}
      {children}
    </>
  );
}
