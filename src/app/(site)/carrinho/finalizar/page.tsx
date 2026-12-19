import Link from "next/link";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { PickupFields } from "@/components/PickupFields";
import { requireApprovedCustomer } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEPT_LABEL, deptFromSlug } from "@/lib/labels";
import { brl, brlUn } from "@/lib/money";
import { placeOrderAction } from "@/lib/order-actions";
import { unitPrice } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { formatDocument, formatPhone } from "@/lib/br";

export const dynamic = "force-dynamic";

export default async function Finalizar({ searchParams }: { searchParams: Promise<{ dep?: string; erro?: string }> }) {
  const c = await requireApprovedCustomer();
  const sp = await searchParams;
  const dep = deptFromSlug(sp.dep);
  if (!dep) redirect("/carrinho");
  const s = await getSettings();
  const items = await db.cartItem.findMany({
    where: { customerId: c.id, variant: { product: { department: dep } } },
    select: { quantity: true, variant: { select: { id: true, sku: true, model: true, color: true, wholesalePrice: true, promoPrice: true, promoUntil: true, priceTiers: { select: { minQty: true, price: true } }, product: { select: { name: true } } } } },
  });
  if (!items.length) redirect("/carrinho");
  let total = new Prisma.Decimal(0);
  const lines = items.map(({ quantity, variant: v }) => {
    const price = unitPrice(v, v.priceTiers, quantity);
    total = total.add(price.mul(quantity));
    return { v, quantity, price };
  });

  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 72, maxWidth: 860 }}>
      <div className="eyebrow">{DEPT_LABEL[dep]}</div>
      <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)", margin: "8px 0 20px" }}>Finalizar pedido</h1>
      <Flash sp={sp} />
      <form action={placeOrderAction} className="stack" style={{ ["--gap" as string]: "20px", marginTop: 16 }}>
        <input type="hidden" name="department" value={dep} />
        <section className="card flat">
          <h3 style={{ marginBottom: 12 }}>1. Revise os itens</h3>
          <div className="table-wrap" style={{ border: 0 }}>
            <table className="table" style={{ minWidth: 0 }}>
              <tbody>
                {lines.map(({ v, quantity, price }) => (
                  <tr key={v.id}><td>{quantity}x <b>{v.product.name}</b><div className="tiny muted">{[v.model, v.color].filter(Boolean).join(" · ")} · {v.sku}</div></td><td className="num">{brlUn(price.mul(quantity))}</td></tr>
                ))}
                <tr><td><b>Total</b>{Number(total) > 0 && lines.some((l) => l.price.isZero()) && <div className="tiny muted">+ itens com preço sob consulta</div>}</td><td className="num total">{Number(total) === 0 ? "Sob consulta" : brl(total)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>Preço e estoque são conferidos de novo no momento em que você confirma.</p>
        </section>

        <section className="card flat">
          <div className="row between"><h3>2. Seus dados</h3><Link href="/conta" className="small" style={{ color: "var(--blue)" }}>Alterar</Link></div>
          <p className="small" style={{ marginTop: 10 }}><b>{c.storeName}</b> · {c.responsibleName}<br />{c.document ? `${formatDocument(c.document)} · ` : ""}{formatPhone(c.whatsapp)} · {c.email}<br />{c.street}, {c.number} — {c.district}, {c.city}/{c.state}</p>
        </section>

        <section className="card flat stack" style={{ ["--gap" as string]: "12px" }}>
          <h3>3. Como você quer receber</h3>
          <PickupFields
            address={`${c.street}, ${c.number}${c.complement ? ` (${c.complement})` : ""} · ${c.district}, ${c.city}/${c.state}`}
            store={`${s.address} · ${s.district}, ${s.city} · ${s.reference}`}
          />
        </section>

        <section className="card flat stack" style={{ ["--gap" as string]: "10px" }}>
          <h3>4. Observações</h3>
          <textarea className="textarea" name="notes" maxLength={1000} placeholder="Ex.: separar por modelo, horário da retirada, outro endereço de entrega" />
        </section>

        <p className="small muted">Ao confirmar, o pedido recebe um número e abrimos o WhatsApp de {DEPT_LABEL[dep].toLowerCase()} para você combinar o pagamento com a nossa equipe.</p>
        <SubmitButton className="btn btn-primary btn-block" pendingText="Registrando pedido…">Confirmar pedido{Number(total) === 0 ? "" : ` · ${brl(total)}`}</SubmitButton>
      </form>
    </div>
  );
}
