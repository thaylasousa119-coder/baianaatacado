"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Visualizador de fotos em tela cheia: deslizar no celular, setas e teclado no computador. */
export function Lightbox({ images, name, start = 0, onClose }: { images: string[]; name: string; start?: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const track = useRef<HTMLDivElement>(null);
  const go = useCallback((n: number) => {
    const k = (n + images.length) % images.length;
    setI(k);
    track.current?.children[k]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [images.length]);

  // Abre na foto escolhida e trava a rolagem da página (só ao abrir).
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    track.current?.children[start]?.scrollIntoView({ block: "nearest", inline: "center" });
    return () => { document.body.style.overflow = prev; };
  }, [start]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, i, onClose]);

  // Renderizado direto no <body> para não herdar transformações do cartão.
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`Fotos de ${name}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <button className="lb-close" onClick={onClose} aria-label="Fechar">×</button>
      <div
        className="lb-track"
        ref={track}
        onScroll={(e) => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / el.clientWidth)); }}
      >
        {images.map((src, k) => (
          <div className="lb-slide" key={src + k} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`${name}, foto ${k + 1}`} />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <>
          <button className="lb-nav prev" onClick={() => go(i - 1)} aria-label="Foto anterior">‹</button>
          <button className="lb-nav next" onClick={() => go(i + 1)} aria-label="Próxima foto">›</button>
          <div className="lb-dots">{images.map((_, k) => <button key={k} className={k === i ? "on" : ""} onClick={() => go(k)} aria-label={`Foto ${k + 1}`} />)}</div>
        </>
      )}
    </div>,
    document.body,
  );
}
