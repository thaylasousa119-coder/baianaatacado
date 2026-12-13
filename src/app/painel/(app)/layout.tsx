import { AdminNav, type NavItem } from "@/components/AdminNav";
import { Brand } from "@/components/Brand";
import { IconBell, IconBox, IconChart, IconImage, IconLayers, IconLog, IconLogout, IconSettings, IconShield, IconTag, IconUsers } from "@/components/icons";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/permissions";
import { staffLogoutAction } from "@/lib/staff-auth-actions";

export const metadata = { title: "Painel", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff();
  const has = (p: Parameters<typeof me.perms.has>[0]) => me.perms.has(p);
  const [pendingCustomers, newOrders, unread] = await Promise.all([
    has("customers.view") ? db.customer.count({ where: { status: { in: ["PENDING_APPROVAL", "PENDING_VERIFICATION"] } } }) : 0,
    has("orders.view") ? db.order.count({ where: { status: "RECEIVED" } }) : 0,
    db.notification.count({ where: { readAt: null } }),
  ]);
  const items: (NavItem & { show: boolean })[] = [
    { href: "/painel", label: "Visão geral", icon: <IconChart size={18} />, show: has("dashboard.view") },
    { href: "/painel/pedidos", label: "Pedidos", icon: <IconBox size={18} />, badge: newOrders, show: has("orders.view") },
    { href: "/painel/lojistas", label: "Lojistas", icon: <IconUsers size={18} />, badge: pendingCustomers, show: has("customers.view") },
    { href: "/painel/produtos", label: "Produtos e estoque", icon: <IconTag size={18} />, show: has("products.view") },
    { href: "/painel/categorias", label: "Categorias", icon: <IconLayers size={18} />, show: has("catalog.categories") },
    { href: "/painel/cores", label: "Cores", icon: <IconLayers size={18} />, show: has("products.edit") },
    { href: "/painel/banners", label: "Banners e campanhas", icon: <IconImage size={18} />, show: has("banners.manage") },
    { href: "/painel/equipe", label: "Equipe e acessos", icon: <IconShield size={18} />, show: has("staff.manage") },
    { href: "/painel/notificacoes", label: "Notificações", icon: <IconBell size={18} />, badge: unread, show: true },
    { href: "/painel/auditoria", label: "Auditoria", icon: <IconLog size={18} />, show: has("audit.view") },
    { href: "/painel/configuracoes", label: "Configurações", icon: <IconSettings size={18} />, show: has("settings.manage") },
    { href: "/painel/seguranca", label: "Minha segurança", icon: <IconShield size={18} />, show: true },
  ];
  const nav = items.filter((i) => i.show).map(({ show: _s, ...i }) => i);
  return (
    <div className="admin">
      <aside className="admin-side">
        <Brand href="/painel" light />
        <AdminNav items={nav} />
        <div className="me">
          <div style={{ color: "#fff", fontWeight: 600 }}>{me.name}</div>
          <div className="tiny">{ROLE_LABEL[me.role]}{!me.totpEnabled && <span style={{ color: "#ffcc66" }}> · 2FA desligado</span>}</div>
          <form action={staffLogoutAction} style={{ marginTop: 10 }}><button className="btn btn-sm" style={{ color: "#fff", padding: 0, background: "none" }}><IconLogout size={16} /> Sair</button></form>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <div className="admin-top">
          <Brand href="/painel" light />
          <form action={staffLogoutAction}><button className="icon-btn" aria-label="Sair" style={{ color: "#fff" }}><IconLogout /></button></form>
        </div>
        <AdminNav items={nav} mobile />
        <main className="admin-main">
          {!me.totpEnabled && (me.role === "MASTER" || me.role === "MANAGER") && (
            <div className="alert warn small" style={{ marginBottom: 18 }}>Sua conta ainda não tem verificação em duas etapas. <a href="/painel/seguranca" style={{ fontWeight: 700, textDecoration: "underline" }}>Ativar agora</a></div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
