import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/Flash";
import { ProductForm } from "@/components/ProductForm";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { duplicateProductAction, productImageAction, saveProductAction, uploadProductImagesAction } from "@/lib/admin-product-actions";
import { db } from "@/lib/db";
import { sortVariantsNatural } from "@/lib/customer-data";

const money = (d: { toString(): string } | null | undefined) => (d ? d.toString().replace(".", ",") : "");

export default async function EditarProduto({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const me = await requireStaff("products.view");
  const { id } = await params;
  const sp = await searchParams;
  const canCost = me.perms.has("products.cost");
  const p = await db.product.findUnique({
    where: { id },
    include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: [{ active: "desc" }, { model: "asc" }, { color: "asc" }], include: { priceTiers: { orderBy: { minQty: "asc" } } } } },
  });
  if (!p) notFound();
  sortVariantsNatural(p);
  p.variants.sort((a, b) => Number(b.active) - Number(a.active));
  const categories = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, department: true, parentId: true } });
  const canEdit = me.perms.has("products.edit");
  const library = await db.color.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { name: true, hex: true, family: true } });
  const variantColors = [...new Set(p.variants.filter((v) => v.active && v.color).map((v) => v.color!))];
  const photoColors = new Set(p.images.filter((i) => i.color).map((i) => i.color!.toLowerCase()));
  const missingPhoto = variantColors.filter((c) => !photoColors.has(c.toLowerCase()));
  const notInLibrary = variantColors.filter((c) => !library.some((l) => l.name.toLowerCase() === c.toLowerCase()));
  const movements = await db.stockMovement.findMany({ where: { variant: { productId: id } }, orderBy: { createdAt: "desc" }, take: 15, include: { variant: { select: { sku: true } }, staff: { select: { name: true } } } });

  return (
    <div className="stack" style={{ ["--gap" as string]: "20px", maxWidth: 1100 }}>
      <div className="admin-head">
        <div><Link href="/painel/produtos" className="small muted">← Produtos</Link><h1 style={{ marginTop: 6 }}>{p.name}</h1><p className="tiny muted">Origem: {p.source === "MANUAL" ? "cadastro manual" : "MercadoPhone"} · criado {p.createdAt.toLocaleDateString("pt-BR")} · atualizado {p.updatedAt.toLocaleString("pt-BR", { timeZone: "America/Fortaleza" })}</p></div>
        {canEdit && <form action={duplicateProductAction}><input type="hidden" name="id" value={p.id} /><SubmitButton className="btn btn-ghost btn-sm">Duplicar produto</SubmitButton></form>}
      </div>
      <Flash sp={sp} />

      <section className="card flat stack" id="fotos" style={{ ["--gap" as string]: "14px" }}>
        <h3>Fotos</h3>
        {missingPhoto.length > 0 && <div className="alert info small"><b>Cores sem foto ({missingPhoto.length}):</b> {missingPhoto.join(", ")}. O lojista vê só a bolinha da cor até você enviar a foto certa.</div>}
        {notInLibrary.length > 0 && <div className="alert warn small">Cores fora da biblioteca (ficam sem amostra): {notInLibrary.join(", ")}. Cadastre em <a href="/painel/cores" style={{ textDecoration: "underline" }}>Cores</a> com o mesmo nome.</div>}
        {p.images.length > 0 ? (
          <div className="media-grid">
            {p.images.map((im) => (
              <div key={im.id} className="m" style={im.isMain ? { outline: "2px solid var(--blue)" } : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" loading="lazy" />
                {canEdit && (
                  <form action={productImageAction} className="acts">
                    <input type="hidden" name="id" value={p.id} /><input type="hidden" name="imageId" value={im.id} />
                    <button name="op" value="left" aria-label="Mover para a esquerda">‹</button>
                    {!im.isMain && <button name="op" value="main">Principal</button>}
                    <button name="op" value="delete">Excluir</button>
                    <button name="op" value="right" aria-label="Mover para a direita">›</button>
                  </form>
                )}
                {canEdit && variantColors.length > 0 && (
                  <form action={productImageAction} className="img-color">
                    <input type="hidden" name="id" value={p.id} /><input type="hidden" name="imageId" value={im.id} /><input type="hidden" name="op" value="color" />
                    <select name="color" defaultValue={im.color ?? ""} aria-label="Cor desta foto" className="select">
                      <option value="">Foto geral</option>
                      {variantColors.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <button className="btn btn-ghost btn-sm">OK</button>
                  </form>
                )}
              </div>
            ))}
          </div>
        ) : <p className="small muted">Nenhuma foto ainda.</p>}
        {canEdit && (
          <form action={uploadProductImagesAction} className="dropzone stack" style={{ ["--gap" as string]: "10px" }}>
            <input type="hidden" name="id" value={p.id} />
            {variantColors.length > 0 && (
              <div className="field" style={{ maxWidth: 320, margin: "0 auto" }}>
                <label>De qual cor são estas fotos?</label>
                <select name="color" className="select" defaultValue={missingPhoto[0] ?? ""}><option value="">Foto geral (todas as cores)</option>{variantColors.map((c) => <option key={c} value={c}>{c}{missingPhoto.includes(c) ? " (sem foto)" : ""}</option>)}</select>
              </div>
            )}
            <p>Envie várias fotos de uma vez (JPG, PNG, WebP, AVIF). No celular, dá para tirar a foto na hora.</p>
            <div className="row" style={{ justifyContent: "center" }}>
              <label className="btn btn-ghost btn-sm">Galeria<input type="file" name="files" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden /></label>
              <label className="btn btn-ghost btn-sm">Câmera<input type="file" name="files" accept="image/*" capture="environment" hidden /></label>
              <SubmitButton className="btn btn-dark btn-sm" pendingText="Enviando…">Enviar fotos</SubmitButton>
            </div>
            <p className="tiny">As fotos são otimizadas para carregar rápido, sem alterar cor ou detalhe. O original fica guardado.</p>
          </form>
        )}
      </section>

      {canEdit ? (
        <ProductForm
          action={saveProductAction}
          categories={categories}
          canPrice={me.perms.has("products.prices")}
          canCost={canCost}
          library={library}
          initial={{
            id: p.id, name: p.name, department: p.department, status: p.status, brand: p.brand ?? "", categoryId: p.categoryId ?? "", description: p.description ?? "", specs: p.specs ?? "",
            warranty: p.warranty ?? "", compatibility: p.compatibility.join(", "), featured: p.featured, isNew: p.isNew, showcase: p.showcase,
            variants: p.variants.map((v) => ({
              id: v.id, sku: v.sku, barcode: v.barcode ?? "", model: v.model ?? "", color: v.color ?? "", wholesalePrice: money(v.wholesalePrice), promoPrice: money(v.promoPrice),
              promoUntil: v.promoUntil ? v.promoUntil.toISOString().slice(0, 10) : "", costPrice: canCost ? money(v.costPrice) : "", minQty: v.minQty, stock: v.stock, minStock: v.minStock, active: v.active,
              tiers: v.priceTiers.map((t) => `${t.minQty}:${money(t.price)}`).join("; "),
            })),
          }}
        />
      ) : (
        <div className="table-wrap"><table className="table"><thead><tr><th>SKU</th><th>Modelo</th><th>Cor</th><th className="num">Estoque</th></tr></thead><tbody>{p.variants.map((v) => <tr key={v.id}><td>{v.sku}</td><td>{v.model}</td><td>{v.color}</td><td className="num">{v.stock}</td></tr>)}</tbody></table></div>
      )}

      {movements.length > 0 && (
        <section className="card flat">
          <h3 style={{ marginBottom: 10 }}>Movimentações de estoque</h3>
          {movements.map((m) => <div key={m.id} className="row between small" style={{ padding: "5px 0", borderBottom: "1px solid var(--line)" }}><span>{m.variant.sku} · {({ ORDER_RESERVE: "reservado por pedido", ORDER_RELEASE: "devolvido (cancelamento)", MANUAL_ADJUST: "ajuste manual", INITIAL: "estoque inicial" } as Record<string, string>)[m.reason] ?? m.reason}{m.staff ? ` · ${m.staff.name}` : ""}</span><span><b style={{ color: m.delta < 0 ? "var(--bad)" : "var(--ok)" }}>{m.delta > 0 ? "+" : ""}{m.delta}</b> · {m.createdAt.toLocaleString("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" })}</span></div>)}
        </section>
      )}
    </div>
  );
}
