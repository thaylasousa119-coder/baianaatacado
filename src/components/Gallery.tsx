"use client";
import { useState } from "react";
import { IconPhone } from "./icons";

export function Gallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  const [i, setI] = useState(0);
  return (
    <div>
      <div className="gallery-main">
        {images[i] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={images[i].url} alt={images[i].alt ?? name} />
        ) : (
          <div className="placeholder-media"><IconPhone /></div>
        )}
      </div>
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((im, idx) => (
            <button key={im.url} className={idx === i ? "active" : ""} onClick={() => setI(idx)} aria-label={`Foto ${idx + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
