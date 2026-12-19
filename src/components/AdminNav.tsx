"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; icon?: React.ReactNode; badge?: number };

export function AdminNav({ items, mobile = false }: { items: NavItem[]; mobile?: boolean }) {
  const p = usePathname();
  const active = (h: string) => (h === "/painel" ? p === h : p === h || p.startsWith(h + "/"));
  if (mobile) {
    return (
      <nav className="admin-mobile-nav" aria-label="Painel">
        {items.map((i) => <Link key={i.href} href={i.href} className={active(i.href) ? "active" : ""}>{i.label}{i.badge ? ` (${i.badge})` : ""}</Link>)}
      </nav>
    );
  }
  return (
    <nav aria-label="Painel">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className={active(i.href) ? "active" : ""}>
          {i.icon}{i.label}{i.badge ? <span className="n">{i.badge}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
