import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/Gallery";
import { QuickBuy } from "@/components/QuickBuy";
import { requireApprovedCustomer } from "@/lib/auth";
import { toQuickRows } from "@/lib/catalog-view";
import { customerProductSelect, sortVariantsNatural } from "@/lib/customer-data";
import { db } from "@/lib/db";
import { DEPT_LABEL, DEPT_SLUG } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function Produto({ params }: { params: Promise<{ slug: string }> }) {
  await requireApprovedCustomer();
  const { slug } = await params;
  const p = await db.product.findFirst({ where: { slug, status: "ACTIVE" }, select: customerProductSelect });
  if (!p) notFound();
  sortVariantsNatural(p);
  return (
    <div className="container" style={{ paddingTop: 24, paddingBottom: 72 }}>
      <nav className="small muted" style={{ marginBottom: 20 }}>
        <Link href={`/catalogo?dep=${DEPT_SLUG[p.department]}`}>{DEPT_LABEL[p.department]}</Link>
        {p.category && <> / <Link href={`/catalogo?dep=${DEPT_SLUG[p.department]}&cat=${p.category.slug}`}>{p.category.name}</Link></>}
      </nav>
      <div className="pdp">
        <div className="fade-up"><Gallery images={p.images} name={p.name} /></div>
        <div className="stack fade-up d1" style={{ ["--gap" as string]: "18px" }}>
          {p.brand && <div className="eyebrow">{p.brand}</div>}
          <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.3rem)" }}>{p.name}</h1>
          {p.compatibility.length > 0 && (p.compatibility.length <= 6 ? <p className="small"><span className="muted">Compatível com:</span> {p.compatibility.join(", ")}</p> : <p className="small"><span className="muted">Compatível com</span> {p.compatibility.length} modelos (veja a lista abaixo)</p>)}
          {p.description && <p className="muted" style={{ whiteSpace: "pre-line" }}>{p.description}</p>}
          <div>
            <div className="label" style={{ marginBottom: 8 }}>Escolha modelos, cores e quantidades</div>
            <QuickBuy rows={toQuickRows(p)} grouped={false} showProduct={false} />
          </div>
          {(p.specs || p.warranty) && (
            <div className="card flat stack" style={{ ["--gap" as string]: "10px" }}>
              {p.specs && <div><div className="label">Especificações</div><p className="small" style={{ whiteSpace: "pre-line", marginTop: 4 }}>{p.specs}</p></div>}
              {p.warranty && <div><div className="label">Garantia</div><p className="small" style={{ marginTop: 4 }}>{p.warranty}</p></div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
