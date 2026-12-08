import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { QuickBuy } from "@/components/QuickBuy";
import { IconGrid, IconList, IconSearch } from "@/components/icons";
import { requireApprovedCustomer } from "@/lib/auth";
import { searchProductIds } from "@/lib/catalog";
import { toCard, toQuickRows } from "@/lib/catalog-view";
import { customerProductSelect } from "@/lib/customer-data";
import { db } from "@/lib/db";
import { DEPT_LABEL, DEPT_SLUG, deptFromSlug } from "@/lib/labels";

export const metadata = { title: "Catálogo" };
export const dynamic = "force-dynamic";

type SP = { dep?: string; cat?: string; q?: string; marca?: string; cor?: string; estoque?: string; promo?: string; modo?: string; p?: string };

export default async function Catalogo({ searchParams }: { searchParams: Promise<SP> }) {
  await requireApprovedCustomer();
  const sp = await searchParams;
  const department = deptFromSlug(sp.dep);
  const quick = sp.modo === "rapido";
  const page = Math.max(1, Number(sp.p) || 1);

  const categories = await db.category.findMany({ where: { hidden: false, ...(department ? { department } : {}) }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const current = categories.find((c) => c.slug === sp.cat) ?? null;
  const { ids, total } = await searchProductIds({
    department,
    categoryId: current?.id,
    q: sp.q,
    brand: sp.marca,
    color: sp.cor,
    inStock: sp.estoque === "1",
    promo: sp.promo === "1",
    page,
    pageSize: quick ? 60 : 24,
  });
  const rows = await db.product.findMany({ where: { id: { in: ids } }, select: customerProductSelect });
  const products = ids.map((id) => rows.find((r) => r.id === id)!).filter(Boolean);
  const brands = await db.product.findMany({ where: { status: "ACTIVE", brand: { not: null }, ...(department ? { department } : {}) }, distinct: ["brand"], select: { brand: true }, orderBy: { brand: "asc" } });

  const qs = (patch: Partial<SP>) => {
    const next = { ...sp, ...patch };
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) u.set(k, v);
    return `/catalogo?${u.toString()}`;
  };
  const roots = categories.filter((c) => !c.parentId);
  const pages = Math.ceil(total / (quick ? 60 : 24));

  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 64 }}>
      <div className="row between" style={{ marginBottom: 18 }}>
        <div>
          <div className="eyebrow">{department ? DEPT_LABEL[department] : "Catálogo completo"}</div>
          <h1 style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)", marginTop: 8 }}>{current?.name ?? (sp.promo ? "Ofertas" : "Catálogo")}</h1>
        </div>
        <nav className="dept-tabs" aria-label="Departamentos">
          <Link href={qs({ dep: undefined, cat: undefined, p: undefined })} className={!department ? "active" : ""}>Todos</Link>
          <Link href={qs({ dep: DEPT_SLUG.ACESSORIOS, cat: undefined, p: undefined })} className={department === "ACESSORIOS" ? "active" : ""}>Acessórios</Link>
          <Link href={qs({ dep: DEPT_SLUG.PECAS, cat: undefined, p: undefined })} className={department === "PECAS" ? "active" : ""}>Peças e ferramentas</Link>
        </nav>
      </div>

      <form action="/catalogo" className="search-bar" role="search">
        {Object.entries(sp).filter(([k, v]) => v && !["q", "p"].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <input className="input" name="q" defaultValue={sp.q} placeholder="Busque por modelo, cor, SKU ou código: “A15 rosa”, “tela iPhone 13”, “fonte 20W”" aria-label="Buscar" />
        <button className="btn btn-dark" aria-label="Buscar"><IconSearch /></button>
      </form>

      <div className="chip-scroll mobile-only" style={{ marginTop: 14 }}>
        <Link className={`chip${!current ? " active" : ""}`} href={qs({ cat: undefined, p: undefined })}>Tudo</Link>
        {roots.map((c) => <Link key={c.id} className={`chip${current?.id === c.id || current?.parentId === c.id ? " active" : ""}`} href={qs({ cat: c.slug, p: undefined })}>{c.name}</Link>)}
      </div>

      <div className="catalog-layout" style={{ marginTop: 8 }}>
        <aside className="filters" aria-label="Filtros">
          <h4>Categorias</h4>
          <Link href={qs({ cat: undefined, p: undefined })} className={!current ? "active" : ""}>Todas</Link>
          {roots.map((c) => (
            <div key={c.id}>
              <Link href={qs({ cat: c.slug, p: undefined })} className={current?.id === c.id ? "active" : ""}>{c.name}</Link>
              {(current?.id === c.id || current?.parentId === c.id) &&
                categories.filter((s) => s.parentId === c.id).map((s) => (
                  <Link key={s.id} href={qs({ cat: s.slug, p: undefined })} className={`sub${current?.id === s.id ? " active" : ""}`}>{s.name}</Link>
                ))}
            </div>
          ))}
          {brands.length > 0 && (
            <>
              <h4>Marca</h4>
              <Link href={qs({ marca: undefined, p: undefined })} className={!sp.marca ? "active" : ""}>Todas</Link>
              {brands.map((b) => <Link key={b.brand} href={qs({ marca: b.brand!, p: undefined })} className={sp.marca === b.brand ? "active" : ""}>{b.brand}</Link>)}
            </>
          )}
          <h4>Disponibilidade</h4>
          <Link href={qs({ estoque: sp.estoque ? undefined : "1", p: undefined })} className={sp.estoque ? "active" : ""}>Só com estoque</Link>
          <Link href={qs({ promo: sp.promo ? undefined : "1", p: undefined })} className={sp.promo ? "active" : ""}>Em oferta</Link>
        </aside>

        <section>
          <div className="toolbar">
            <span className="small muted">{total} {total === 1 ? "produto" : "produtos"}{sp.q ? ` para “${sp.q}”` : ""}</span>
            <div className="row" style={{ gap: 8 }}>
              <Link href={qs({ estoque: sp.estoque ? undefined : "1", p: undefined })} className={`chip${sp.estoque ? " active" : ""}`}>Com estoque</Link>
              <div className="view-toggle" role="group" aria-label="Modo de visualização">
                <Link href={qs({ modo: undefined, p: undefined })} className={!quick ? "active" : ""} aria-label="Modo visual"><span className="row" style={{ gap: 6 }}><IconGrid size={16} /> Visual</span></Link>
                <Link href={qs({ modo: "rapido", p: undefined })} className={quick ? "active" : ""} aria-label="Compra rápida"><span className="row" style={{ gap: 6 }}><IconList size={16} /> Compra rápida</span></Link>
              </div>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <h3>Nada encontrado</h3>
              <p className="muted" style={{ marginTop: 8 }}>Tente outra palavra ou limpe os filtros.</p>
              <Link href="/catalogo" className="btn btn-ghost" style={{ marginTop: 16 }}>Limpar filtros</Link>
            </div>
          ) : quick ? (
            <QuickBuy rows={products.flatMap(toQuickRows)} />
          ) : (
            <div className="grid grid-4" style={{ gridTemplateColumns: undefined }}>
              {products.map((p) => <ProductCard key={p.id} p={toCard(p)} href={`/produto/${p.slug}`} />)}
            </div>
          )}

          {pages > 1 && (
            <nav className="pagination" aria-label="Páginas">
              {page > 1 && <Link className="btn btn-ghost btn-sm" href={qs({ p: String(page - 1) })}>Anterior</Link>}
              <span className="small muted" style={{ alignSelf: "center" }}>Página {page} de {pages}</span>
              {page < pages && <Link className="btn btn-ghost btn-sm" href={qs({ p: String(page + 1) })}>Próxima</Link>}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
