import { Flash } from "@/components/Flash";
import { colorAction } from "@/lib/admin-color-actions";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function Cores({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string; q?: string }> }) {
  await requireStaff("products.edit");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const all = await db.color.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const used = await db.variant.groupBy({ by: ["color"], where: { color: { not: null }, active: true }, _count: true });
  const withPhoto = new Set((await db.productImage.findMany({ where: { color: { not: null } }, select: { color: true }, distinct: ["color"] })).map((i) => i.color!.toLowerCase()));
  const usage = new Map(used.map((u) => [u.color!.toLowerCase(), u._count]));
  const families = [...new Set(all.map((c) => c.family))];
  const list = q ? all.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())) : all;
  const semFoto = all.filter((c) => usage.has(c.name.toLowerCase()) && !withPhoto.has(c.name.toLowerCase()));

  return (
    <div className="stack" style={{ ["--gap" as string]: "20px", maxWidth: 1000 }}>
      <div className="admin-head"><div><h1>Cores</h1><p className="small muted">{all.length} cores na biblioteca · {usage.size} em uso em produtos. A biblioteca não é estoque: o lojista só compra a cor que tem variação cadastrada no produto.</p></div></div>
      <Flash sp={sp} />
      {semFoto.length > 0 && <div className="alert info small"><b>Pendência de foto:</b> {semFoto.map((c) => c.name).join(", ")}. Envie a foto na página do produto e marque a cor.</div>}

      <form action={colorAction} className="card flat form-grid two" style={{ alignItems: "end" }}>
        <input type="hidden" name="op" value="create" />
        <div className="field"><label>Nova cor</label><input className="input" name="name" required maxLength={40} placeholder="Ex.: Azul lavanda" /></div>
        <div className="field"><label>Cor (HEX)</label><input className="input" name="hex" type="color" defaultValue="#171717" style={{ height: 44, padding: 4 }} /></div>
        <div className="field"><label>Família</label><select className="select" name="family">{families.map((f) => <option key={f}>{f}</option>)}<option value="__nova">+ Nova família…</option></select></div>
        <div className="field"><label>Nova família (se escolheu acima)</label><input className="input" name="newFamily" maxLength={40} /></div>
        <div className="field span-2"><label>Referência do fornecedor (opcional)</label><input className="input" name="supplierRef" maxLength={60} /></div>
        <button className="btn btn-primary">Criar cor</button>
      </form>

      <form className="row"><input className="input grow" name="q" defaultValue={q} placeholder="Buscar cor" type="search" /><button className="btn btn-ghost">Buscar</button></form>

      {families.map((f) => {
        const cs = list.filter((c) => c.family === f);
        if (!cs.length) return null;
        return (
          <section key={f} className="card flat">
            <h3 style={{ marginBottom: 8 }}>{f} <span className="tiny muted">({cs.length})</span></h3>
            {cs.map((c) => {
              const n = usage.get(c.name.toLowerCase()) ?? 0;
              return (
                <form key={c.id} id={`c-${c.id}`} action={colorAction} className="color-admin-row" style={{ opacity: c.active ? 1 : 0.5 }}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="color" name="hex" defaultValue={c.hex} aria-label={`HEX de ${c.name}`} />
                  <input className="input" name="name" defaultValue={c.name} aria-label="Nome" maxLength={40} />
                  <select className="select" name="family" defaultValue={c.family} aria-label="Família">{families.map((x) => <option key={x}>{x}</option>)}</select>
                  <input className="input" name="supplierRef" defaultValue={c.supplierRef ?? ""} placeholder="Ref. fornecedor" aria-label="Referência do fornecedor" />
                  <span className="tiny muted">{c.hex}{n ? ` · ${n} variações` : ""}{n && !withPhoto.has(c.name.toLowerCase()) ? " · sem foto" : ""}</span>
                  <span className="row" style={{ gap: 4 }}>
                    <button className="btn btn-ghost btn-sm" name="op" value="save">Salvar</button>
                    <button className="btn btn-ghost btn-sm" name="op" value="toggle">{c.active ? "Desativar" : "Ativar"}</button>
                  </span>
                </form>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
