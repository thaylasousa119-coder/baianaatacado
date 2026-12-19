"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBox, IconCart, IconGrid, IconUser } from "./icons";

export function TabBar({ cartCount }: { cartCount: number }) {
  const p = usePathname();
  const cur = (href: string) => (p === href || p.startsWith(href + "/") ? "page" : undefined);
  return (
    <nav className="tabbar" aria-label="Navegação do lojista">
      <Link href="/catalogo" aria-current={cur("/catalogo")}><IconGrid />Catálogo</Link>
      <Link href="/carrinho" aria-current={cur("/carrinho")} className="cart-pill">
        <IconCart />Carrinho{cartCount > 0 ? ` (${cartCount})` : ""}
      </Link>
      <Link href="/pedidos" aria-current={cur("/pedidos")}><IconBox />Pedidos</Link>
      <Link href="/conta" aria-current={cur("/conta")}><IconUser />Conta</Link>
    </nav>
  );
}
