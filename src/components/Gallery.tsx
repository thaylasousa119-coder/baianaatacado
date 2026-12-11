"use client";
import { useRef, useState } from "react";
import { Lightbox } from "./Lightbox";
import { IconPhone } from "./icons";

/** Galeria do produto: desliza no celular, miniaturas no computador, toque para tela cheia. */
export function Gallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const show = (k: number) => { setI(k); box.current?.scrollTo({ left: k * box.current.clientWidth, behavior: "smooth" }); };
  if (!images.length) return <div className="gallery-main"><div className="placeholder-media"><IconPhone /></div></div>;
  return (
    <div>
      <div
        className="gallery-swipe"
        onScroll={(e) => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / el.clientWidth)); }}
        ref={box}
      >
        {images.map((im, k) => (
          <button key={im.url} type="button" className="gallery-main" onClick={() => setOpen(true)} aria-label="Ampliar foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.url} alt={im.alt ?? `${name}, foto ${k + 1}`} loading={k === 0 ? "eager" : "lazy"} />
          </button>
        ))}
      </div>
      {images.length > 1 && (
        <>
          <div className="gallery-dots" aria-hidden>{images.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
          <div className="thumbs">
            {images.map((im, idx) => (
              <button key={im.url} className={idx === i ? "active" : ""} onClick={() => show(idx)} aria-label={`Foto ${idx + 1}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </>
      )}
      {open && <Lightbox images={images.map((x) => x.url)} name={name} start={i} onClose={() => setOpen(false)} />}
    </div>
  );
}
