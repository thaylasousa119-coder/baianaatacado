"use client";
import { useState } from "react";
import { ColorPicker } from "./ColorPicker";
import { SubmitButton } from "./SubmitButton";

export type VariantInput = {
  id?: string; sku: string; barcode: string; model: string; color: string; wholesalePrice: string; promoPrice: string; promoUntil: string;
  costPrice: string; minQty: number; stock: number; minStock: number; active: boolean; tiers: string;
};
export type ProductInput = {
  id?: string; name: string; department: string; status: string; brand: string; categoryId: string; description: string; specs: string;
  warranty: string; compatibility: string; featured: boolean; isNew: boolean; showcase: boolean; variants: VariantInput[];
};
type Cat = { id: string; name: string; department: string; parentId: string | null };

const emptyVariant = (): VariantInput => ({ sku: "", barcode: "", model: "", color: "", wholesalePrice: "", promoPrice: "", promoUntil: "", costPrice: "", minQty: 1, stock: 0, minStock: 0, active: true, tiers: "" });

export function ProductForm({ initial, categories, action, canPrice, canCost, library = [] }: { initial: ProductInput; categories: Cat[]; action: (fd: FormData) => Promise<void>; canPrice: boolean; canCost: boolean; library?: { name: string; hex: string; family: string }[] }) {
  const [p, setP] = useState(initial);
  const [vs, setVs] = useState<VariantInput[]>(initial.variants.length ? initial.variants : [emptyVariant()]);
  const cats = categories.filter((c) => c.department === p.department);
  const roots = cats.filter((c) => !c.parentId);
  const setV = (i: number, patch: Partial<VariantInput>) => setVs((a) => a.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  // Gera variações a partir de listas de modelos e cores (ex.: 5 modelos × 3 cores = 15 SKUs).
  const [gen, setGen] = useState({ models: "", colors: "", prefix: "", price: "", stock: "", minQty: "" });
  function generate() {
    const models = gen.models.split(",").map((s) => s.trim()).filter(Boolean);
    const colors = gen.colors.split(",").map((s) => s.trim()).filter(Boolean);
    const ms = models.length ? models : [""];
    const cs = colors.length ? colors : [""];
    const clean = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 12);
    const out: VariantInput[] = [];
    for (const m of ms) for (const c of cs) out.push({ ...emptyVariant(), model: m, color: c, wholesalePrice: gen.price, stock: Math.max(0, Number(gen.stock) || 0), minQty: Math.max(1, Number(gen.minQty) || 1), sku: [gen.prefix || "SKU", clean(m), clean(c)].filter(Boolean).join("-") });
    setVs((a) => [...a.filter((v) => v.sku || v.id), ...out]);
  }

  return (
    <form action={action} className="stack" style={{ ["--gap" as string]: "20px" }}>
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(vs)} />
      <section className="card flat stack" style={{ ["--gap" as string]: "16px" }}>
        <h3>Produto</h3>
        <div className="form-grid two">
          <div className="field span-2"><label>Nome comercial</label><input className="input" name="name" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required /></div>
          <div className="field"><label>Departamento</label><select className="select" name="department" value={p.department} onChange={(e) => setP({ ...p, department: e.target.value, categoryId: "" })}><option value="ACESSORIOS">Acessórios</option><option value="PECAS">Peças, ferramentas e maquinários</option></select></div>
          <div className="field"><label>Categoria</label><select className="select" name="categoryId" value={p.categoryId} onChange={(e) => setP({ ...p, categoryId: e.target.value })}><option value="">Sem categoria</option>{roots.map((r) => [<option key={r.id} value={r.id}>{r.name}</option>, ...cats.filter((c) => c.parentId === r.id).map((c) => <option key={c.id} value={c.id}>— {c.name}</option>)])}</select></div>
          <div className="field"><label>Marca</label><input className="input" name="brand" value={p.brand} onChange={(e) => setP({ ...p, brand: e.target.value })} /></div>
          <div className="field"><label>Situação</label><select className="select" name="status" value={p.status} onChange={(e) => setP({ ...p, status: e.target.value })}><option value="DRAFT">Rascunho (não aparece)</option><option value="ACTIVE">Publicado</option><option value="HIDDEN">Oculto</option></select></div>
          <div className="field span-2"><label>Compatibilidade</label><input className="input" name="compatibility" value={p.compatibility} onChange={(e) => setP({ ...p, compatibility: e.target.value })} placeholder="iPhone 15, iPhone 15 Pro, Galaxy A15" /><span className="hint">Separe por vírgula. Entra na busca.</span></div>
          <div className="field span-2"><label>Descrição</label><textarea className="textarea" name="description" value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} /></div>
          <div className="field"><label>Especificações técnicas</label><textarea className="textarea" name="specs" value={p.specs} onChange={(e) => setP({ ...p, specs: e.target.value })} /></div>
          <div className="field"><label>Garantia</label><input className="input" name="warranty" value={p.warranty} onChange={(e) => setP({ ...p, warranty: e.target.value })} placeholder="Ex.: 90 dias" /></div>
        </div>
        <div className="row">
          <label className="check"><input type="checkbox" name="featured" checked={p.featured} onChange={(e) => setP({ ...p, featured: e.target.checked })} /> <span>Destaque no catálogo</span></label>
          <label className="check"><input type="checkbox" name="isNew" checked={p.isNew} onChange={(e) => setP({ ...p, isNew: e.target.checked })} /> <span>Lançamento</span></label>
          <label className="check"><input type="checkbox" name="showcase" checked={p.showcase} onChange={(e) => setP({ ...p, showcase: e.target.checked })} /> <span>Mostrar na vitrine pública (sem preço)</span></label>
        </div>
      </section>

      <section className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <div className="row between"><h3>Variações, preços e estoque</h3><span className="tiny muted">Cada linha é um SKU (modelo + cor).</span></div>
        {!canPrice && <div className="alert info small">Você pode editar estoque e dados, mas não preços.</div>}
        <details className="card flat" style={{ background: "var(--paper)" }} open={!initial.variants.length || undefined}>
          <summary style={{ cursor: "pointer", fontWeight: 600 }}>Gerar variações de uma vez (modelos × cores da paleta)</summary>
          <div className="form-grid two" style={{ marginTop: 12 }}>
            <div className="field"><label>Modelos</label><input className="input" value={gen.models} onChange={(e) => setGen({ ...gen, models: e.target.value })} placeholder="iPhone 15, iPhone 15 Pro, iPhone 16" /></div>
            <div className="field"><label>Cores</label><input className="input" value={gen.colors} onChange={(e) => setGen({ ...gen, colors: e.target.value })} placeholder="Preto, Transparente, Rosa" /></div>
            {library.length > 0 && (
              <div className="field span-2">
                <label>Toque nas cores da paleta ({gen.colors.split(",").filter((x) => x.trim()).length} escolhidas)</label>
                <div className="lib-swatches">
                  {library.map((c) => {
                    const list = gen.colors.split(",").map((x) => x.trim()).filter(Boolean);
                    const on = list.some((x) => x.toLowerCase() === c.name.toLowerCase());
                    return (
                      <button type="button" key={c.name} className={on ? "on" : ""} title={`${c.name} · ${c.family}`} aria-pressed={on}
                        onClick={() => setGen({ ...gen, colors: (on ? list.filter((x) => x.toLowerCase() !== c.name.toLowerCase()) : [...list, c.name]).join(", ") })}>
                        <i style={{ background: c.hex }} /><span>{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="field"><label>Prefixo do SKU</label><input className="input" value={gen.prefix} onChange={(e) => setGen({ ...gen, prefix: e.target.value.toUpperCase() })} placeholder="CASE-MAG" /></div>
            <div className="field"><label>Estoque de cada uma</label><input className="input" value={gen.stock} onChange={(e) => setGen({ ...gen, stock: e.target.value.replace(/\D/g, "") })} inputMode="numeric" placeholder="10" /></div>
            <div className="field"><label>Qtd. mínima por pedido</label><input className="input" value={gen.minQty} onChange={(e) => setGen({ ...gen, minQty: e.target.value.replace(/\D/g, "") })} inputMode="numeric" placeholder="1" /></div>
            {canPrice && <div className="field"><label>Preço de atacado</label><input className="input" value={gen.price} onChange={(e) => setGen({ ...gen, price: e.target.value })} placeholder="18,90" /></div>}
          </div>
          <button type="button" className="btn btn-dark btn-sm" style={{ marginTop: 12 }} onClick={generate}>Gerar variações</button>
        </details>
        {vs.map((v, i) => (
          <div key={v.id ?? `n${i}`} className="variant-row" style={!v.active ? { opacity: 0.55 } : undefined}>
            <div className="field"><label>SKU</label><input className="input" value={v.sku} onChange={(e) => setV(i, { sku: e.target.value.toUpperCase() })} required /></div>
            <div className="field"><label>Modelo</label><input className="input" value={v.model} onChange={(e) => setV(i, { model: e.target.value })} /></div>
            <div className="field"><label>Cor</label>{library.length ? <ColorPicker value={v.color} library={library} onChange={(c) => setV(i, { color: c })} /> : <input className="input" value={v.color} onChange={(e) => setV(i, { color: e.target.value })} />}</div>
            <div className="field"><label>Atacado R$</label><input className="input" value={v.wholesalePrice} onChange={(e) => setV(i, { wholesalePrice: e.target.value })} disabled={!canPrice} inputMode="decimal" /></div>
            <div className="field"><label>Promo R$</label><input className="input" value={v.promoPrice} onChange={(e) => setV(i, { promoPrice: e.target.value })} disabled={!canPrice} inputMode="decimal" /></div>
            {canCost ? <div className="field"><label>Custo R$</label><input className="input" value={v.costPrice} onChange={(e) => setV(i, { costPrice: e.target.value })} inputMode="decimal" /></div> : <div />}
            <div className="field"><label>Estoque</label><input className="input" value={v.stock} onChange={(e) => setV(i, { stock: Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0) })} inputMode="numeric" /></div>
            <div className="field"><label>Mín. alerta</label><input className="input" value={v.minStock} onChange={(e) => setV(i, { minStock: Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0) })} inputMode="numeric" /></div>
            <div className="row" style={{ gap: 4 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setV(i, { active: !v.active })}>{v.active ? "Desativar" : "Ativar"}</button>
              {!v.id && <button type="button" className="btn btn-danger btn-sm" onClick={() => setVs((a) => a.filter((_, j) => j !== i))} aria-label="Remover">×</button>}
            </div>
            <details style={{ gridColumn: "1 / -1" }}>
              <summary className="small" style={{ cursor: "pointer", color: "var(--ink-3)" }}>Mais: código de barras, promoção até, qtd. mínima, preços por quantidade</summary>
              <div className="form-grid two" style={{ marginTop: 10 }}>
                <div className="field"><label>Código de barras</label><input className="input" value={v.barcode} onChange={(e) => setV(i, { barcode: e.target.value })} /></div>
                <div className="field"><label>Promoção válida até</label><input className="input" type="date" value={v.promoUntil} onChange={(e) => setV(i, { promoUntil: e.target.value })} disabled={!canPrice} /></div>
                <div className="field"><label>Quantidade mínima por pedido</label><input className="input" value={v.minQty} onChange={(e) => setV(i, { minQty: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) })} inputMode="numeric" /></div>
                <div className="field"><label>Preços por quantidade</label><input className="input" value={v.tiers} onChange={(e) => setV(i, { tiers: e.target.value })} disabled={!canPrice} placeholder="10:17,90; 50:16,50" /><span className="hint">A partir de 10 un. R$ 17,90; a partir de 50 un. R$ 16,50.</span></div>
              </div>
            </details>
          </div>
        ))}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setVs((a) => [...a, emptyVariant()])}>+ Adicionar variação</button>
        
      </section>
      <SubmitButton pendingText="Salvando…">Salvar produto</SubmitButton>
    </form>
  );
}
