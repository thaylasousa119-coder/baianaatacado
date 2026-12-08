"use client";
import { useEffect, useRef, useState } from "react";

export type Slide = { id: string; mediaType: "IMAGE" | "VIDEO"; mediaUrl: string; mobileMediaUrl: string | null; title: string | null };

/** Banner de campanha: troca suave entre fotos e vídeos cadastrados no painel. */
export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 700px)");
    const on = () => setMobile(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (slides.length < 2) return;
    const cur = slides[i];
    // Vídeo avança quando termina; foto fica 6,5s.
    if (cur.mediaType === "IMAGE") timer.current = setTimeout(() => setI((x) => (x + 1) % slides.length), 6500);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [i, slides]);

  return (
    <>
      <div className="hero-media" aria-hidden>
        {slides.map((s, idx) => {
          const src = mobile && s.mobileMediaUrl ? s.mobileMediaUrl : s.mediaUrl;
          const isVideo = s.mediaType === "VIDEO";
          return (
            <div key={s.id} className={`hero-slide${idx === i ? " active" : ""}`}>
              {isVideo ? (
                <video
                  src={src}
                  muted
                  playsInline
                  autoPlay={idx === i}
                  loop={slides.length === 1}
                  preload={idx === 0 ? "auto" : "metadata"}
                  ref={(el) => { if (el) { if (idx === i) { el.currentTime = 0; void el.play().catch(() => {}); } else el.pause(); } }}
                  onEnded={() => setI((x) => (x + 1) % slides.length)}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={s.title ?? ""} fetchPriority={idx === 0 ? "high" : "low"} loading={idx === 0 ? "eager" : "lazy"} />
              )}
            </div>
          );
        })}
      </div>
      {slides.length > 1 && (
        <div className="hero-dots">
          {slides.map((s, idx) => (
            <button key={s.id} className={idx === i ? "active" : ""} aria-label={`Banner ${idx + 1}`} onClick={() => setI(idx)} />
          ))}
        </div>
      )}
    </>
  );
}
