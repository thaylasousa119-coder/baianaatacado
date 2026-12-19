"use client";
import { useEffect, useState } from "react";

/** Logo após o pedido ser gravado, abre o WhatsApp do departamento com a mensagem pronta. */
export function WhatsAppRedirect({ url, auto }: { url: string; auto: boolean }) {
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!auto) return;
    const key = `wa-opened:${url.length}:${url.slice(-40)}`;
    if (sessionStorage.getItem(key)) return;
    const t = setTimeout(() => { sessionStorage.setItem(key, "1"); setOpened(true); window.location.href = url; }, 1200);
    return () => clearTimeout(t);
  }, [url, auto]);
  return (
    <a href={url} target="_blank" rel="noopener" className="btn btn-whatsapp btn-block">
      {opened ? "Abrir o WhatsApp de novo" : "Enviar pedido no WhatsApp"}
    </a>
  );
}
