"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { addGradeToCart } from "@/lib/cart-actions";
import { useActiveColor } from "./ColorContext";
import type { QuickRow } from "./QuickBuy";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const brlUn = (n: number) => (n === 0 ? "sob consulta" : brl(n));
const collator = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export type GradeColor = { hex: string; family: string };

function priceFor(r: QuickRow, q: number) {
  const tier = [...r.tiers].sort((a, b) => b.minQty - a.minQty).find((t) => q >= t.minQty);
  return tier && tier.price < r.price ? tier.price : r.price;
}

/**
 * Compra em grade: o lojista marca quantidades por modelo e cor e manda tudo de uma vez.
 * Pensado para celular (lista vertical, botões grandes). O servidor confere estoque e mínimo antes de gravar.
 */
export function GradeBuy({ rows, colors, storageKey }: { rows: QuickRow[]; colors: Record<string, GradeColor>; storageKey: string }) {
  const { color: activeColor, setColor } = useActiveColor();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<string | null>(null);
  const [findModel, setFindModel] = useState("");
  const [findColor, setFindColor] = useState("");
  const [family, setFamily] = useState("");
  const [showSummary, setShowSummary] = useState(false);
  const loaded = useRef(false);

  // Agrupa por modelo (ordem natural: iPhone 11, 11 Pro, 12...).
  const models = useMemo(() => {
    const m = new Map<string, QuickRow[]>();
    for (const r of rows) {
      const k = r.model || "Único";
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(r);
    }
    return [...m.entries()].sort((a, b) => collator.compare(a[0], b[0]));
  }, [rows]);
  const hasColors = rows.some((r) => r.color);
  const families = useMemo(() => [...new Set(rows.map((r) => (r.color ? colors[r.color]?.family : undefined)).filter((f): f is string => !!f))], [rows, colors]);
  const distinctColors = new Set(rows.map((r) => r.color).filter(Boolean)).size;
  const byId = useMemo(() => new Map(rows.map((r) => [r.variantId, r])), [rows]);

  // Guarda a seleção ao trocar de página/modelo (mesma aba).
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || "{}") as Record<string, number>;
      const clean: Record<string, number> = {};
      for (const [id, q] of Object.entries(saved)) { const r = byId.get(id); if (r && q > 0) clean[id] = Math.min(q, r.stock); }
      setQty(clean);
    } catch { /* sem sessionStorage */ }
    loaded.current = true;
    if (models.length === 1) setOpen(models[0][0]);
  }, [storageKey, byId, models]);
  useEffect(() => {
    if (!loaded.current) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify(qty)); } catch { /* ignore */ }
  }, [qty, storageKey]);

  function setQ(r: QuickRow, n: number) {
    n = Math.max(0, Math.min(r.stock, Math.floor(n) || 0));
    setQty((s) => ({ ...s, [r.variantId]: n }));
    setErrors((e) => { if (!e[r.variantId]) return e; const x = { ...e }; delete x[r.variantId]; return x; });
    setMsg(null);
  }
  const step = (r: QuickRow, dir: 1 | -1) => {
    const cur = qty[r.variantId] ?? 0;
    if (dir === 1) setQ(r, cur === 0 ? Math.max(1, r.minQty) : cur + 1);
    else setQ(r, cur - 1 < r.minQty ? 0 : cur - 1);
  };

  const selected = rows.filter((r) => (qty[r.variantId] ?? 0) > 0);
  const units = selected.reduce((a, r) => a + qty[r.variantId], 0);
  const total = selected.reduce((a, r) => a + priceFor(r, qty[r.variantId]) * qty[r.variantId], 0);
  const belowMin = selected.filter((r) => qty[r.variantId] < r.minQty);
  const modelUnits = (rs: QuickRow[]) => rs.reduce((a, r) => a + (qty[r.variantId] ?? 0), 0);
  const modelsWithQty = models.filter(([, rs]) => modelUnits(rs) > 0);

  const prices = rows.map((r) => r.price);
  const pmin = Math.min(...prices), pmax = Math.max(...prices);
  const tierKey = (r: QuickRow) => JSON.stringify(r.tiers);
  const sharedTiers = rows.length && rows[0].tiers.length && rows.every((r) => tierKey(r) === tierKey(rows[0])) && pmin === pmax ? rows[0].tiers : null;

  function submit() {
    if (belowMin.length) { setMsg({ ok: false, text: `Alguns itens estão abaixo do mínimo: ${belowMin.map((r) => `${label(r)} (mín. ${r.minQty})`).join(", ")}.` }); return; }
    setMsg(null);
    start(async () => {
      const res = await addGradeToCart(selected.map((r) => ({ variantId: r.variantId, qty: qty[r.variantId] })));
      setMsg({ ok: res.ok, text: res.message });
      if (res.ok) { setQty({}); setErrors({}); setShowSummary(false); }
      else if (res.errors) setErrors(res.errors);
    });
  }

  const fm = norm(findModel.trim()), fc = norm(findColor.trim());
  const visibleModels = fm ? models.filter(([m]) => norm(m).includes(fm)) : models;
  const colorOk = (r: QuickRow) => (!fc || norm(r.color ?? "").includes(fc)) && (!family || (r.color && colors[r.color]?.family === family));

  return (
    <div className="grade">
      <div className="grade-price">
        <span className="muted small">Preço de atacado por unidade</span>
        <b>{pmax === 0 ? "Preço sob consulta" : pmin === pmax ? brl(pmin) : `${brl(pmin)} a ${brl(pmax)}`}</b>
      </div>
      {sharedTiers && (
        <div className="grade-tiers">
          {sharedTiers.map((t) => <span key={t.minQty}><b>{brl(t.price)}</b> a partir de {t.minQty} un. do mesmo modelo</span>)}
        </div>
      )}

      {(models.length > 8 || distinctColors > 8) && (
        <div className="grade-filters">
          {models.length > 8 && <input className="input" type="search" placeholder={`Buscar entre ${models.length} modelos`} value={findModel} onChange={(e) => setFindModel(e.target.value)} aria-label="Buscar modelo" />}
          {distinctColors > 8 && (
            <>
              <input className="input" type="search" placeholder={`Buscar entre ${distinctColors} cores`} value={findColor} onChange={(e) => setFindColor(e.target.value)} aria-label="Buscar cor" />
              {families.length > 1 && (
                <div className="chips" role="group" aria-label="Família de cores">
                  <button type="button" className={!family ? "on" : ""} onClick={() => setFamily("")}>Todas</button>
                  {families.map((f) => <button type="button" key={f} className={family === f ? "on" : ""} onClick={() => setFamily(family === f ? "" : f)}>{f}</button>)}
                </div>
              )}
            </>
          )}
        </div>
      )}

      <div className="grade-list">
        {visibleModels.map(([model, rs]) => {
          const mu = modelUnits(rs);
          const single = rs.length === 1 && !rs[0].color;
          if (single) {
            const r = rs[0];
            return (
              <div key={model} className={`grade-model single${errors[r.variantId] ? " has-error" : ""}`}>
                <div className="grade-row">
                  <div className="grade-label">
                    <b>{model}</b>
                    <Hint r={r} q={qty[r.variantId] ?? 0} showPrice={pmin !== pmax} hideTiers={!!sharedTiers} />
                    {errors[r.variantId] && <span className="grade-err">{errors[r.variantId]}</span>}
                  </div>
                  <Stepper r={r} q={qty[r.variantId] ?? 0} onStep={step} onSet={setQ} />
                </div>
              </div>
            );
          }
          const isOpen = open === model || !!fc || !!family;
          const list = rs.filter(colorOk).sort((a, b) => collator.compare(a.color ?? "", b.color ?? ""));
          if ((fc || family) && !list.length) return null;
          const swatches = rs.filter((r) => r.color).slice(0, 5);
          return (
            <div key={model} className={`grade-model${isOpen ? " open" : ""}`}>
              <button type="button" className="grade-head" onClick={() => setOpen(isOpen && open === model ? null : model)} aria-expanded={isOpen}>
                <span className="grade-head-name"><b>{model}</b><span className="tiny muted">{rs.length} {hasColors ? (rs.length === 1 ? "cor" : "cores") : "opções"}</span></span>
                {!isOpen && swatches.length > 0 && <span className="mini-swatches" aria-hidden>{swatches.map((r) => <i key={r.variantId} style={{ background: colors[r.color!]?.hex ?? "#d0d4da" }} />)}{rs.length > 5 && <em>+{rs.length - 5}</em>}</span>}
                {mu > 0 && <span className="grade-count">{mu} un.</span>}
                <span className="chev" aria-hidden />
              </button>
              {isOpen && (
                <div className="grade-body">
                  {list.map((r) => {
                    const q = qty[r.variantId] ?? 0;
                    const hex = r.color ? colors[r.color]?.hex : undefined;
                    const active = !!r.color && activeColor === r.color;
                    return (
                      <div key={r.variantId} className={`grade-row${r.stock <= 0 ? " out" : ""}${errors[r.variantId] ? " has-error" : ""}`}>
                        <button type="button" className={`swatch-btn${active ? " on" : ""}`} onClick={() => r.color && setColor(r.color)} aria-label={`Ver a cor ${r.color ?? ""}`} aria-pressed={active} disabled={!r.color}>
                          <i style={{ background: hex ?? "#d0d4da" }} />
                        </button>
                        <div className="grade-label" onClick={() => r.color && setColor(r.color)}>
                          <b>{r.color || "Único"}</b>
                          <Hint r={r} q={q} showPrice={pmin !== pmax} hideTiers={!!sharedTiers} />
                          {errors[r.variantId] && <span className="grade-err">{errors[r.variantId]}</span>}
                        </div>
                        <Stepper r={r} q={q} onStep={step} onSet={setQ} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        {!visibleModels.length && <p className="small muted" style={{ padding: "16px 0" }}>Nenhum modelo encontrado.</p>}
      </div>

      {msg && <div className={`alert ${msg.ok ? "success" : "error"}`} style={{ marginTop: 12 }} role="status">{msg.text} {msg.ok && <Link href="/carrinho" style={{ fontWeight: 700, textDecoration: "underline" }}>Ver carrinho</Link>}</div>}

      <div className={`grade-bar${selected.length ? " has" : ""}`} aria-live="polite">
        {showSummary && selected.length > 0 && (
          <div className="grade-summary">
            {modelsWithQty.map(([m, rs]) => (
              <div key={m} className="grade-summary-model">
                <div className="row between"><b>{m}</b><span>{modelUnits(rs)} un.</span></div>
                {rs.filter((r) => qty[r.variantId] > 0).map((r) => (
                  <div key={r.variantId} className="row between small muted">
                    <span>{r.color ? `${r.color} · ` : ""}{qty[r.variantId]} × {brlUn(priceFor(r, qty[r.variantId]))}</span>
                    <span>{brlUn(priceFor(r, qty[r.variantId]) * qty[r.variantId])}</span>
                  </div>
                ))}
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setQty({}); setShowSummary(false); }}>Limpar seleção</button>
          </div>
        )}
        <div className="grade-bar-main">
          <button type="button" className="grade-totals" onClick={() => setShowSummary((s) => !s)} disabled={!selected.length} aria-expanded={showSummary}>
            {selected.length ? (
              <>
                <b>{units} un.</b>
                <span className="tiny">{modelsWithQty.length} {modelsWithQty.length === 1 ? "modelo" : "modelos"} · {selected.length} {selected.length === 1 ? "item" : "itens"} · ver resumo</span>
                <b className="grade-total">{selected.some((r) => priceFor(r, qty[r.variantId]) === 0) ? (total > 0 ? `${brl(total)} + consulta` : "Sob consulta") : brl(total)}</b>
              </>
            ) : <span className="small">Marque as quantidades e adicione tudo de uma vez</span>}
          </button>
          <button type="button" className="btn btn-primary" disabled={!selected.length || pending} onClick={submit}>{pending ? "Conferindo…" : "Adicionar"}</button>
        </div>
      </div>
    </div>
  );
}

function label(r: QuickRow) { return [r.model, r.color].filter(Boolean).join(" ") || "Item"; }

function Hint({ r, q, showPrice, hideTiers }: { r: QuickRow; q: number; showPrice: boolean; hideTiers?: boolean }) {
  const p = priceFor(r, Math.max(q, 1));
  return (
    <span className="tiny muted grade-hint">
      {r.stock <= 0 ? <span className="badge bad">Esgotado</span> : r.stock < 10 ? <span style={{ color: "var(--warn)" }}>Últimas {r.stock}</span> : <span>{r.stock}{"\u00a0"}em estoque</span>}
      {r.minQty > 1 && <span> · mín.{"\u00a0"}{r.minQty}{"\u00a0"}un.</span>}
      {(showPrice || (q > 0 && p < r.price)) && <span> · {p === 0 ? "sob consulta" : `${brl(p)}/un.`}</span>}
      {r.tiers.length > 0 && !hideTiers && <span style={{ color: "var(--blue)" }}> · {r.tiers.map((t) => `${t.minQty}+ ${brl(t.price)}`).join(" · ")}</span>}
      {q > 0 && <span> · <b style={{ color: "var(--graphite)" }}>{brlUn(p * q)}</b></span>}
    </span>
  );
}

function Stepper({ r, q, onStep, onSet }: { r: QuickRow; q: number; onStep: (r: QuickRow, d: 1 | -1) => void; onSet: (r: QuickRow, n: number) => void }) {
  const out = r.stock <= 0;
  return (
    <div className={`stepper${q > 0 ? " on" : ""}`}>
      <button type="button" onClick={() => onStep(r, -1)} disabled={out || q === 0} aria-label={`Menos ${label(r)}`}>−</button>
      <input
        inputMode="numeric"
        value={q ? String(q) : ""}
        placeholder="0"
        disabled={out}
        aria-label={`Quantidade ${label(r)}`}
        onChange={(e) => onSet(r, Number(e.target.value.replace(/\D/g, "")))}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button type="button" onClick={() => onStep(r, 1)} disabled={out || q >= r.stock} aria-label={`Mais ${label(r)}`}>+</button>
    </div>
  );
}
