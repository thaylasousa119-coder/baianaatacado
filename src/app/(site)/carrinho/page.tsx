import Link from "next/link";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireApprovedCustomer } from "@/lib/auth";
import { removeCartLine, setCartQty } from "@/lib/cart-actions";
import { db } from "@/lib/db";
import { DEPARTMENTS, DEPT_LABEL, DEPT_SLUG } from "@/lib/labels";
import { brl } from "@/lib/money";
import { unitPrice } from "@/lib/pricing";
import { Prisma } from "@prisma/client";

export const metadata = { title: "Carrinho" };
export const dynamic = "force-dynamic";

export default async function Carrinho({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const c = await requireApprovedCustomer();
  const sp = await searchParams;
  const items = await db.cartItem.findMany({
    where: { customerId: c.id },
    orderBy: { createdAt: "asc" },
    select: {
      quantity: true,
      variant: {
        select: {
          id: true, sku: true, model: true, color: true, wholesalePrice: true, promoPrice: true, promoUntil: true, stock: true, active: true, minQty: true,
          priceTiers: { select: { minQty: true, price: true } },
          product: { select: { name: true, slug: true, status: true, department: true, images: { orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } } } },
        },
      },
    },
  });

  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 72, maxWidth: 980 }}>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)", marginBottom: 8 }}>Carrinho</h1>
      <p className="muted" style={{ marginBottom: 20 }}>Acessórios e peças são pedidos separados, cada um com o seu atendimento.</p>
      <Flash sp={sp} />
      {items.length === 0 && (
        <div className="card" style={{ textAlign: "center", marginTop: 16 }}>
          <h3>Seu carrinho está vazio</h3>
          <Link href="/catalogo" className="btn btn-primary" style={{ marginTop: 16 }}>Ir ao catálogo</Link>
        </div>
      )}
      {DEPARTMENTS.map((dep) => {
        const lines = items.filter((i) => i.variant.product.department === dep);
        if (!lines.length) return null;
        let total = new Prisma.Decimal(0);
        let problems = 0;
        return (
          <section key={dep} className="cart-dept" style={{ marginTop: 20 }}>
            <header><h3>{DEPT_LABEL[dep]}</h3><span className="small muted">{lines.length} {lines.length === 1 ? "item" : "itens"}</span></header>
            {lines.map(({ quantity, variant: v }) => {
              const price = unitPrice(v, v.priceTiers, quantity);
              const sub = price.mul(quantity);
              total = total.add(sub);
              const unavailable = !v.active || v.product.status !== "ACTIVE";
              const short = v.stock < quantity;
              if (unavailable || short) problems++;
              return (
                <div key={v.id} className="cart-line">
                  <div className="cart-thumb">{v.product.images[0] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={v.product.images[0].url} alt="" loading="lazy" />}</div>
                  <div style={{ minWidth: 0 }}>
                    <Link href={`/produto/${v.product.slug}`} style={{ fontWeight: 600 }}>{v.product.name}</Link>
                    <div className="small muted">{[v.model, v.color].filter(Boolean).join(" · ")} · SKU {v.sku}</div>
                    <div className="small">{Number(price) === 0 ? <b>Preço sob consulta</b> : <>{brl(price)} un. · <b>{brl(sub)}</b></>}</div>
                    {unavailable && <span className="badge bad">Indisponível</span>}
                    {!unavailable && short && <span className="badge warn">Só {v.stock} em estoque</span>}
                  </div>
                  <form action={setCartQty} className="row" style={{ gap: 6, gridColumn: "2" }}>
                    <input type="hidden" name="variantId" value={v.id} />
                    <input className="input qty-input" name="qty" inputMode="numeric" defaultValue={quantity} aria-label="Quantidade" min={0} />
                    <SubmitButton className="btn btn-ghost btn-sm" pendingText="…">Atualizar</SubmitButton>
                  </form>
                  <form action={removeCartLine} style={{ gridColumn: "2" }}>
                    <input type="hidden" name="variantId" value={v.id} />
                    <button className="btn btn-sm" style={{ color: "var(--bad)", padding: 0, background: "none", minHeight: 0 }}>Remover</button>
                  </form>
                </div>
              );
            })}
            <div className="cart-foot">
              <div><span className="small muted">Total</span><div className="total">{Number(total) === 0 && lines.length ? "Sob consulta" : brl(total)}</div>{Number(total) > 0 && lines.some(({ quantity, variant: v }) => unitPrice(v, v.priceTiers, quantity).isZero()) && <div className="tiny muted">+ itens com preço sob consulta</div>}</div>
              {problems > 0 ? (
                <span className="small" style={{ color: "var(--bad)" }}>Ajuste os itens destacados para continuar.</span>
              ) : (
                <Link href={`/carrinho/finalizar?dep=${DEPT_SLUG[dep]}`} className="btn btn-primary">Finalizar pedido de {dep === "ACESSORIOS" ? "acessórios" : "peças"}</Link>
              )}
            </div>
          </section>
        );
      })}
      {items.length > 0 && (
        <div className="delivery-strip">
          <div><b>Enviamos para todo o Brasil</b><span>Frete e prazo combinados no WhatsApp.</span></div>
          <div><b>Retirada em Mossoró</b><span>Seu pedido fica separado na loja.</span></div>
          <div><b>Alguém vai buscar?</b><span>Táxi, mototáxi ou sua equipe: é só informar o nome.</span></div>
        </div>
      )}
    </div>
  );
}
