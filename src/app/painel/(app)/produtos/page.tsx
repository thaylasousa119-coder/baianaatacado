import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEPT_SHORT } from "@/lib/labels";
import { brl } from "@/lib/money";
import { normalize } from "@/lib/text";

const STATUS: Record<string, [string, string]> = { DRAFT: ["Rascunho", "warn"], ACTIVE: ["Publicado", "ok"], HIDDEN: ["Oculto", ""] };

export default async function ProdutosAdmin({ searchParams }: { searchParams: Promise<{ q?: string; dep?: string; st?: string; estoque?: string; ok?: string }> }) {
  const me = await requireStaff("products.view");
  const sp = await searchParams;
  const term = normalize(sp.q ?? "");
  const where: Prisma.ProductWhereInput = {
    ...(sp.dep === "ACESSORIOS" || sp.dep === "PECAS" ? { department: sp.dep } : {}),
    ...(sp.st && STATUS[sp.st] ? { status: sp.st as "DRAFT" } : {}),
    ...(term ? { AND: term.split(" ").map((w) => ({ searchText: { contains: w } })) } : {}),
  };
  let products = await db.product.findMany({ where, orderBy: { updatedAt: "desc" }, take: 300, include: { category: { select: { name: true } }, images: { where: { isMain: true }, take: 1 }, variants: { where: { active: true }, select: { stock: true, minStock: true, wholesalePrice: true, promoPrice: true } } } });
  if (sp.estoque === "baixo") products = products.filter((p) => p.variants.some((v) => v.stock <= v.minStock));
  return (
    <div>
      <div className="admin-head">
        <div><div className="eyebrow">Catálogo</div><h1 style={{ marginTop: 6 }}>Produtos e estoque</h1></div>
        {me.perms.has("products.edit") && me.perms.has("products.prices") && <Link href="/painel/produtos/novo" className="btn btn-primary btn-sm">Novo produto</Link>}
      </div>
      <form className="row" style={{ marginBottom: 16 }}>
        <input className="input grow" name="q" defaultValue={sp.q} placeholder="Nome, SKU, modelo, cor, código de barras" style={{ minWidth: 220 }} />
        <select className="select" name="dep" defaultValue={sp.dep ?? ""} style={{ width: "auto" }}><option value="">Departamentos</option><option value="ACESSORIOS">Acessórios</option><option value="PECAS">Peças</option></select>
        <select className="select" name="st" defaultValue={sp.st ?? ""} style={{ width: "auto" }}><option value="">Situação</option><option value="ACTIVE">Publicados</option><option value="DRAFT">Rascunhos</option><option value="HIDDEN">Ocultos</option></select>
        <select className="select" name="estoque" defaultValue={sp.estoque ?? ""} style={{ width: "auto" }}><option value="">Estoque</option><option value="baixo">Abaixo do mínimo</option></select>
        <button className="btn btn-dark">Filtrar</button>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th></th><th>Produto</th><th>Depto.</th><th>Categoria</th><th>Situação</th><th className="num">SKUs</th><th className="num">Estoque</th><th className="num">Preço</th></tr></thead>
          <tbody>
            {products.map((p) => {
              const stock = p.variants.reduce((a, v) => a + v.stock, 0);
              const low = p.variants.some((v) => v.stock <= v.minStock);
              const min = p.variants.length ? Math.min(...p.variants.map((v) => Number(v.promoPrice ?? v.wholesalePrice))) : null;
              return (
                <tr key={p.id}>
                  <td style={{ width: 52 }}><div className="cart-thumb" style={{ width: 40, height: 40 }}>{p.images[0] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.images[0].url} alt="" />}</div></td>
                  <td><Link href={`/painel/produtos/${p.id}`} style={{ color: "var(--blue)", fontWeight: 600 }}>{p.name}</Link>{p.featured && <span className="badge info" style={{ marginLeft: 6 }}>Destaque</span>}{p.images.length === 0 && <div className="tiny muted">sem foto</div>}</td>
                  <td>{DEPT_SHORT[p.department]}</td>
                  <td className="small">{p.category?.name ?? "—"}</td>
                  <td><span className={`badge ${STATUS[p.status][1]}`}>{STATUS[p.status][0]}</span></td>
                  <td className="num">{p.variants.length}</td>
                  <td className="num">{low ? <span className={`badge ${stock === 0 ? "bad" : "warn"}`}>{stock}</span> : stock}</td>
                  <td className="num">{min !== null ? brl(min) : "—"}</td>
                </tr>
              );
            })}
            {!products.length && <tr><td colSpan={8} className="muted" style={{ textAlign: "center", padding: 32 }}>Nenhum produto.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
