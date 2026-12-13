"use client";
import { useEffect, useRef, useState } from "react";

export type LibColor = { name: string; hex: string; family: string };
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Escolha da cor da variação pela paleta (página Cores). Mostra a bolinha; nada de digitar. */
export function ColorPicker({ value, onChange, library }: { value: string; onChange: (v: string) => void; library: LibColor[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const current = library.find((c) => c.name.toLowerCase() === value.toLowerCase());
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const list = q ? library.filter((c) => norm(c.name).includes(norm(q))) : library;
  const families = [...new Set(list.map((c) => c.family))];
  return (
    <div className="cpick" ref={box}>
      <button type="button" className="input cpick-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <i style={{ background: current?.hex ?? "transparent" }} className={current ? "" : "empty"} />
        <span>{value || "Sem cor"}</span>
        {value && !current && <em title="Esta cor não está na paleta">fora da paleta</em>}
      </button>
      {open && (
        <div className="cpick-pop" role="dialog" aria-label="Escolher cor">
          <input className="input" autoFocus placeholder="Buscar cor" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="cpick-list">
            <button type="button" className={`cpick-opt${!value ? " on" : ""}`} onClick={() => { onChange(""); setOpen(false); }}><i className="empty" /><span>Sem cor</span></button>
            {families.map((f) => (
              <div key={f}>
                <div className="tiny muted cpick-fam">{f}</div>
                <div className="cpick-grid">
                  {list.filter((c) => c.family === f).map((c) => (
                    <button type="button" key={c.name} className={`cpick-opt${current?.name === c.name ? " on" : ""}`} onClick={() => { onChange(c.name); setOpen(false); setQ(""); }}>
                      <i style={{ background: c.hex }} /><span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {!list.length && <p className="small muted">Nenhuma cor com esse nome. Crie em Painel → Cores.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
