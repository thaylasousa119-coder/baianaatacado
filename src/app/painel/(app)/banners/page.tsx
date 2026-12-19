import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireStaff } from "@/lib/auth";
import { bannerAction, bannerCreateAction } from "@/lib/admin-misc-actions";
import { db } from "@/lib/db";

export default async function Banners({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff("banners.manage");
  const sp = await searchParams;
  const banners = await db.banner.findMany({ orderBy: { sortOrder: "asc" } });
  const now = new Date();
  return (
    <div className="stack" style={{ ["--gap" as string]: "20px", maxWidth: 1000 }}>
      <div className="admin-head"><div><div className="eyebrow">Página inicial</div><h1 style={{ marginTop: 6 }}>Banners e campanhas</h1></div></div>
      <Flash sp={sp} />
      <form action={bannerCreateAction} className="card flat stack" style={{ ["--gap" as string]: "14px" }}>
        <h3>Novo banner</h3>
        <p className="small muted">Foto (JPG, PNG, WebP) ou vídeo (MP4, WebM, até 80 MB). O vídeo roda sem som, em loop, ao abrir o site. Ideal: horizontal 1920×1080; versão vertical opcional para celular (1080×1350).</p>
        <div className="form-grid two">
          <div className="field"><label>Foto ou vídeo (computador)</label><input className="input" type="file" name="media" accept="image/*,video/mp4,video/webm" required /></div>
          <div className="field"><label>Versão para celular (opcional)</label><input className="input" type="file" name="mobileMedia" accept="image/*,video/mp4,video/webm" /></div>
          <div className="field"><label>Título (opcional)</label><input className="input" name="title" maxLength={120} placeholder="Ex.: Black Friday do lojista" /></div>
          <div className="field"><label>Texto (opcional)</label><input className="input" name="subtitle" maxLength={240} /></div>
          <div className="field"><label>Texto do botão</label><input className="input" name="ctaLabel" maxLength={40} placeholder="Ver ofertas" /></div>
          <div className="field"><label>Link do botão</label><input className="input" name="ctaUrl" placeholder="/catalogo?promo=1" /></div>
          <div className="field"><label>Começa em</label><input className="input" type="date" name="startsAt" /></div>
          <div className="field"><label>Termina em</label><input className="input" type="date" name="endsAt" /></div>
        </div>
        <SubmitButton pendingText="Enviando…">Publicar banner</SubmitButton>
      </form>
      <div className="grid grid-2">
        {banners.map((b) => {
          const live = b.active && (!b.startsAt || b.startsAt <= now) && (!b.endsAt || b.endsAt > now);
          return (
            <div key={b.id} className="card flat stack" style={{ ["--gap" as string]: "10px", padding: 12 }}>
              <div style={{ aspectRatio: "16/9", background: "var(--navy)", borderRadius: 6, overflow: "hidden" }}>
                {b.mediaType === "VIDEO" ? <video src={b.mediaUrl} muted loop playsInline autoPlay style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={b.mediaUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              </div>
              <div className="row between"><b>{b.title || "Sem título"}</b><span className={`badge ${live ? "ok" : ""}`}>{live ? "No ar" : b.active ? "Agendado/expirado" : "Pausado"}</span></div>
              <p className="tiny muted">{b.mediaType === "VIDEO" ? "Vídeo" : "Foto"}{b.mobileMediaUrl ? " · com versão celular" : ""}{b.startsAt ? ` · de ${b.startsAt.toLocaleDateString("pt-BR")}` : ""}{b.endsAt ? ` até ${b.endsAt.toLocaleDateString("pt-BR")}` : ""}</p>
              <form action={bannerAction} className="row" style={{ gap: 6 }}>
                <input type="hidden" name="id" value={b.id} />
                <button className="icon-btn" name="op" value="up" aria-label="Antes">↑</button>
                <button className="icon-btn" name="op" value="down" aria-label="Depois">↓</button>
                <button className="btn btn-ghost btn-sm" name="op" value="toggle">{b.active ? "Pausar" : "Ativar"}</button>
                <SubmitButton className="btn btn-danger btn-sm" name="op" value="delete" confirm="Excluir este banner?">Excluir</SubmitButton>
              </form>
            </div>
          );
        })}
      </div>
      {!banners.length && <p className="muted small">Sem banners: a página inicial mostra o fundo institucional em azul.</p>}
    </div>
  );
}
