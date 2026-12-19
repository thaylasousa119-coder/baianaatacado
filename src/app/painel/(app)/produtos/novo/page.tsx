import { Flash } from "@/components/Flash";
import { ProductForm } from "@/components/ProductForm";
import { requireStaff } from "@/lib/auth";
import { saveProductAction } from "@/lib/admin-product-actions";
import { db } from "@/lib/db";

export default async function NovoProduto({ searchParams }: { searchParams: Promise<{ erro?: string; dep?: string }> }) {
  const me = await requireStaff("products.edit");
  const sp = await searchParams;
  const categories = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, department: true, parentId: true } });
  const library = await db.color.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { name: true, hex: true, family: true } });
  return (
    <div style={{ maxWidth: 1100 }}>
      <div className="admin-head"><h1>Novo produto</h1></div>
      <Flash sp={sp} />
      <p className="small muted" style={{ margin: "8px 0 16px" }}>Salve primeiro; depois você adiciona as fotos (galeria ou câmera do celular).</p>
      <ProductForm
        action={saveProductAction}
        categories={categories}
        canPrice={me.perms.has("products.prices")}
        canCost={me.perms.has("products.cost")}
        library={library}
        initial={{ name: "", department: sp.dep === "PECAS" ? "PECAS" : "ACESSORIOS", status: "DRAFT", brand: "", categoryId: "", description: "", specs: "", warranty: "", compatibility: "", featured: false, isNew: false, showcase: false, variants: [] }}
      />
    </div>
  );
}
