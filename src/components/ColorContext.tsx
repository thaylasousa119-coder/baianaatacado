"use client";
import { createContext, useContext, useState } from "react";
import { Gallery } from "./Gallery";

type Ctx = { color: string | null; setColor: (c: string | null) => void };
const C = createContext<Ctx>({ color: null, setColor: () => {} });
export const useActiveColor = () => useContext(C);

/** Guarda a cor escolhida na página do produto, para a galeria trocar a foto sem recarregar. */
export function ColorProvider({ children }: { children: React.ReactNode }) {
  const [color, setColor] = useState<string | null>(null);
  return <C.Provider value={{ color, setColor }}>{children}</C.Provider>;
}

type Img = { url: string; alt: string | null; color: string | null };

/** Galeria que mostra primeiro as fotos da cor escolhida. Sem foto da cor, mostra as fotos gerais (nunca outra cor). */
export function ColorGallery({ images, name }: { images: Img[]; name: string }) {
  const { color } = useActiveColor();
  const general = images.filter((i) => !i.color);
  const ofColor = color ? images.filter((i) => i.color?.toLowerCase() === color.toLowerCase()) : [];
  const shown = ofColor.length ? [...ofColor, ...general] : general.length ? general : images;
  const key = ofColor.length ? `c:${color}` : "geral";
  return (
    <div className="color-gallery" key={key}>
      <Gallery images={shown} name={color && ofColor.length ? `${name} ${color}` : name} />
      {color && !ofColor.length && images.length > 0 && <p className="tiny muted" style={{ marginTop: 8 }}>Ainda sem foto na cor {color}. A foto mostra o modelo.</p>}
    </div>
  );
}
