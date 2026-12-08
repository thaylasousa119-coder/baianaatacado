import Link from "next/link";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { notificationsReadAction } from "@/lib/admin-misc-actions";
import { db } from "@/lib/db";

export default async function Notificacoes() {
  await requireStaff();
  const list = await db.notification.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="stack" style={{ ["--gap" as string]: "16px", maxWidth: 860 }}>
      <div className="admin-head"><h1>Notificações</h1><form action={notificationsReadAction}><SubmitButton className="btn btn-ghost btn-sm">Marcar todas como lidas</SubmitButton></form></div>
      <div className="card flat">
        {list.length ? list.map((n) => (
          <div key={n.id} className="row between" style={{ padding: "10px 0", borderBottom: "1px solid var(--line)", alignItems: "flex-start" }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: n.readAt ? 400 : 700 }}>{!n.readAt && <span className="badge info" style={{ marginRight: 6 }}>nova</span>}{n.link ? <Link href={n.link} style={{ color: "var(--blue)" }}>{n.title}</Link> : n.title}</div>
              {n.body && <div className="small muted">{n.body}</div>}
            </div>
            <span className="tiny muted" style={{ whiteSpace: "nowrap" }}>{n.createdAt.toLocaleString("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" })}</span>
          </div>
        )) : <p className="small muted">Nada por aqui.</p>}
      </div>
    </div>
  );
}
