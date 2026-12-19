import { Flash } from "@/components/Flash";
import { requireStaff } from "@/lib/auth";
import { categoryAction } from "@/lib/admin-misc-actions";
import { db } from "@/lib/db";
import { DEPARTMENTS, DEPT_LABEL } from "@/lib/labels";

export default async function Categorias({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff("catalog.categories");
  const sp = await searchParams;
  const cats = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } });
  const Row = ({ c, sub }: { c: (typeof cats)[number]; sub?: boolean }) => (
    <div className="row between" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)", paddingLeft: sub ? 22 : 0, opacity: c.hidden ? 0.5 : 1 }}>
      <form action={categoryAction} className="row grow" style={{ gap: 6 }}>
        <input type="hidden" name="id" value={c.id} />
        <input className="input" name="name" defaultValue={c.name} style={{ minHeight: 36, maxWidth: 280 }} aria-label="Nome" />
        <button className="btn btn-ghost btn-sm" name="op" value="rename">Salvar</button>
        <span className="tiny muted">{c._count.products} produtos{c.hidden ? " · oculta" : ""}</span>
      </form>
      {!sub && (
        <form action={categoryAction} className="row" style={{ gap: 6 }}>
          <input type="hidden" name="id" value={c.id} />
          {c.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.imageUrl} alt="" style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 8 }} /> : null}
          <input type="file" name="image" accept="image/png,image/webp,image/jpeg" aria-label={`Foto de ${c.name}`} style={{ maxWidth: 190, fontSize: 12 }} />
          <button className="btn btn-ghost btn-sm" name="op" value="image">{c.imageUrl ? "Trocar foto" : "Enviar foto"}</button>
          {c.imageUrl && <button className="btn btn-ghost btn-sm" name="op" value="noimage">Tirar foto</button>}
        </form>
      )}
      <form action={categoryAction} className="row" style={{ gap: 4 }}>
        <input type="hidden" name="id" value={c.id} />
        <button className="icon-btn" name="op" value="up" aria-label="Subir">↑</button>
        <button className="icon-btn" name="op" value="down" aria-label="Descer">↓</button>
        <button className="btn btn-ghost btn-sm" name="op" value="toggle">{c.hidden ? "Mostrar" : "Ocultar"}</button>
        <button className="btn btn-danger btn-sm" name="op" value="delete">Excluir</button>
      </form>
    </div>
  );
  return (
    <div className="stack" style={{ ["--gap" as string]: "20px", maxWidth: 1000 }}>
      <div className="admin-head"><h1>Categorias</h1></div>
      <p className="small muted">A foto da categoria é opcional e aparece no trilho de categorias da página inicial. Sem foto, o site usa uma ilustração.</p>
      <Flash sp={sp} />
      <form action={categoryAction} className="card flat row" style={{ alignItems: "flex-end" }}>
        <input type="hidden" name="op" value="create" />
        <div className="field grow"><label>Nova categoria</label><input className="input" name="name" required /></div>
        <div className="field"><label>Departamento</label><select className="select" name="department">{DEPARTMENTS.map((d) => <option key={d} value={d}>{DEPT_LABEL[d]}</option>)}</select></div>
        <div className="field"><label>Dentro de (opcional)</label><select className="select" name="parentId"><option value="">— principal —</option>{cats.filter((c) => !c.parentId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <button className="btn btn-primary">Criar</button>
      </form>
      {DEPARTMENTS.map((d) => (
        <section key={d} className="card flat">
          <h3 style={{ marginBottom: 8 }}>{DEPT_LABEL[d]}</h3>
          {cats.filter((c) => c.department === d && !c.parentId).map((c) => (
            <div key={c.id}><Row c={c} />{cats.filter((s) => s.parentId === c.id).map((s) => <Row key={s.id} c={s} sub />)}</div>
          ))}
        </section>
      ))}
    </div>
  );
}
