import Link from "next/link";
import { HeroCarousel, type Slide } from "@/components/HeroCarousel";
import { ProductCard } from "@/components/ProductCard";
import { IconArrow, IconBolt, IconChat, IconClock, IconPin, IconShield, IconStar, IconTruck } from "@/components/icons";
import { currentCustomer } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatPhone } from "@/lib/br";

export const dynamic = "force-dynamic";

export default async function Home() {
  const now = new Date();
  const [s, customer, banners, cats, showcase] = await Promise.all([
    getSettings(),
    currentCustomer(),
    db.banner.findMany({
      where: { active: true, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] },
      orderBy: { sortOrder: "asc" },
    }),
    db.category.findMany({ where: { parentId: null, hidden: false }, orderBy: { sortOrder: "asc" } }),
    // Vitrine pública: só produtos marcados para a vitrine. Nenhum preço ou estoque sai daqui.
    db.product.findMany({
      where: { status: "ACTIVE", showcase: true },
      select: { slug: true, name: true, brand: true, isNew: true, images: { orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true } } },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
  ]);
  const approved = customer?.status === "APPROVED";
  const years = now.getFullYear() - s.foundedYear;
  const slides: Slide[] = banners.map((b) => ({ id: b.id, mediaType: b.mediaType, mediaUrl: b.mediaUrl, mobileMediaUrl: b.mobileMediaUrl, title: b.title }));
  const lead = banners[0];
  const acc = cats.filter((c) => c.department === "ACESSORIOS").slice(0, 7);
  const pec = cats.filter((c) => c.department === "PECAS").slice(0, 7);

  return (
    <>
      <section className="hero">
        {slides.length ? <HeroCarousel slides={slides} /> : <div className="hero-default"><div className="grid-lines" /></div>}
        <div className="container hero-content">
          <div className="hero-badge fade-up">Atacado Digital · Desde {s.foundedYear}</div>
          <h1 className="fade-up d1" style={{ marginTop: 18, maxWidth: 820 }}>{lead?.title || s.heroHeadline}</h1>
          <p className="lead fade-up d2">{lead?.subtitle || s.heroText}</p>
          <div className="hero-actions fade-up d3">
            {approved ? (
              <Link href="/catalogo" className="btn btn-light">Ver catálogo <IconArrow size={18} /></Link>
            ) : (
              <>
                <Link href={lead?.ctaUrl || "/cadastro"} className="btn btn-primary">{lead?.ctaLabel || "Quero ser lojista"} <IconArrow size={18} /></Link>
                <Link href="/entrar" className="btn btn-ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }}>Já tenho acesso</Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="stat-strip reveal">
            <div><b>{years}+ anos</b><span>conectando pessoas ao melhor da tecnologia</span></div>
            <div><b>Linha Apple</b><span>nosso forte, com curadoria premium</span></div>
            <div><b>2 departamentos</b><span>acessórios · peças e maquinários</span></div>
            <div><b>Retirada ágil</b><span>separamos, você ou seu táxi busca</span></div>
          </div>
        </div>
      </section>

      <section className="section" id="departamentos" style={{ paddingTop: 24 }}>
        <div className="container">
          <div className="section-head reveal">
            <div>
              <div className="eyebrow">Departamentos</div>
              <h2 style={{ marginTop: 10 }}>Tudo o que o seu balcão precisa.</h2>
              <p>Dois departamentos, cada um com catálogo, carrinho e atendimento próprios.</p>
            </div>
          </div>
          <div className="grid grid-2">
            <Link href={approved ? "/catalogo?dep=acessorios" : "/cadastro"} className="dept-card reveal">
              <div className="bg" />
              <div className="eyebrow" style={{ color: "#9fb7ff" }}>Departamento 01</div>
              <h3 style={{ marginTop: 10 }}>Acessórios</h3>
              <p>Cases premium, películas 3D, cerâmica, hidrogel e de câmera, carregadores, cabos, power banks e cases para MacBook e iPad.</p>
              <div className="chips">{acc.map((c) => <span key={c.id}>{c.name}</span>)}</div>
              <span className="go">{approved ? "Abrir catálogo" : "Solicitar acesso"} <IconArrow size={18} /></span>
            </Link>
            <Link href={approved ? "/catalogo?dep=pecas" : "/cadastro"} className="dept-card alt reveal d1">
              <div className="bg" />
              <div className="eyebrow" style={{ color: "#c9d0da" }}>Departamento 02</div>
              <h3 style={{ marginTop: 10 }}>Peças, ferramentas e maquinários</h3>
              <p>Telas, baterias, conectores, flex, câmeras e o equipamento de bancada para a sua assistência técnica.</p>
              <div className="chips">{pec.map((c) => <span key={c.id}>{c.name}</span>)}</div>
              <span className="go">{approved ? "Abrir catálogo" : "Solicitar acesso"} <IconArrow size={18} /></span>
            </Link>
          </div>
        </div>
      </section>

      {showcase.length > 0 && (
        <section className="section paper">
          <div className="container">
            <div className="section-head reveal">
              <div>
                <div className="eyebrow">Novidades e destaques</div>
                <h2 style={{ marginTop: 10 }}>Chegou na Baiana.</h2>
                <p>{approved ? "Veja preços e disponibilidade no catálogo." : "Preços e estoque ficam visíveis para lojistas aprovados."}</p>
              </div>
              <Link href={approved ? "/catalogo" : "/cadastro"} className="btn btn-ghost">{approved ? "Ver tudo" : "Solicitar acesso"}</Link>
            </div>
            <div className="grid grid-4">
              {showcase.map((p, i) => (
                <div key={p.slug} className={`reveal d${i % 4}`}>
                  <ProductCard p={{ slug: p.slug, name: p.name, brand: p.brand, isNew: p.isNew, image: p.images[0]?.url ?? null }} href={approved ? `/produto/${p.slug}` : undefined} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section dark" id="como-funciona">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <div className="eyebrow" style={{ color: "#8fa9ff" }}>Como funciona</div>
              <h2 style={{ marginTop: 10 }}>Do cadastro à retirada, sem perder tempo.</h2>
              <p>O pedido é montado aqui e fechado com o nosso time pelo WhatsApp.</p>
            </div>
          </div>
          <div className="steps reveal">
            <div className="step"><h3>Solicite seu acesso</h3><p>Cadastre sua loja ou assistência. Nossa equipe confere e aprova.</p></div>
            <div className="step"><h3>Monte o pedido</h3><p>Preços de atacado, estoque real e compra rápida em lista para grandes quantidades.</p></div>
            <div className="step"><h3>Feche no WhatsApp</h3><p>O pedido chega numerado ao departamento certo. Pagamento combinado com o atendimento.</p></div>
            <div className="step"><h3>Retire ou mande buscar</h3><p>Separamos tudo. Você retira na loja ou envia táxi ou motoboy.</p></div>
          </div>
        </div>
      </section>

      <section className="section" id="sobre">
        <div className="container grid grid-2" style={{ alignItems: "center", gap: 48 }}>
          <div className="reveal">
            <div className="eyebrow">Nossa história</div>
            <h2 style={{ marginTop: 10 }}>{years} anos de Baiana Celular. Pessoas em primeiro lugar.</h2>
            <p className="muted" style={{ marginTop: 18, fontSize: "1.05rem" }}>{s.aboutText}</p>
          </div>
          <div className="grid grid-2 reveal d1">
            <div className="feature"><div className="ico"><IconStar /></div><h3>Curadoria premium</h3><p>Linha Apple como especialidade e produtos selecionados de outras marcas.</p></div>
            <div className="feature"><div className="ico"><IconBolt /></div><h3>Compra rápida</h3><p>Vários modelos, cores e quantidades de uma vez, sem abrir produto por produto.</p></div>
            <div className="feature"><div className="ico"><IconShield /></div><h3>Acesso exclusivo</h3><p>Preços e estoque só para lojistas aprovados. Seus dados protegidos.</p></div>
            <div className="feature"><div className="ico"><IconChat /></div><h3>Atendimento de verdade</h3><p>Cada departamento com time e WhatsApp próprios.</p></div>
          </div>
        </div>
      </section>

      <section className="section paper" id="loja">
        <div className="container grid grid-2" style={{ gap: 40, alignItems: "start" }}>
          <div className="reveal">
            <div className="eyebrow">Retirada</div>
            <h2 style={{ marginTop: 10 }}>Separado e pronto para buscar.</h2>
            <p className="muted" style={{ marginTop: 14 }}>{s.pickupInfo}</p>
            <div className="stack" style={{ marginTop: 28, ["--gap" as string]: "14px" }}>
              <div className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}><IconPin /><div><b>{s.storeName}</b><br />{s.address} · {s.district}<br />{s.city} · <span className="muted">{s.reference}</span></div></div>
              {s.hours && <div className="row" style={{ flexWrap: "nowrap" }}><IconClock /><span>{s.hours}</span></div>}
              <div className="row" style={{ flexWrap: "nowrap" }}><IconTruck /><span>Aceitamos retirada por táxi, motoboy ou funcionário: é só informar o nome no pedido.</span></div>
            </div>
            <a href={s.mapsUrl} target="_blank" rel="noopener" className="btn btn-dark" style={{ marginTop: 28 }}>Abrir no mapa <IconArrow size={18} /></a>
          </div>
          <div className="grid reveal d1">
            <a className="feature" href={`https://wa.me/55${s.whatsappAcessorios}`} target="_blank" rel="noopener">
              <div className="ico"><IconChat /></div>
              <h3>Acessórios</h3>
              <p>{formatPhone(s.whatsappAcessorios)}</p>
            </a>
            <a className="feature" href={`https://wa.me/55${s.whatsappPecas}`} target="_blank" rel="noopener">
              <div className="ico"><IconChat /></div>
              <h3>Peças, ferramentas e maquinários</h3>
              <p>{formatPhone(s.whatsappPecas)}</p>
            </a>
          </div>
        </div>
      </section>

      {!approved && (
        <section className="section">
          <div className="container" style={{ textAlign: "center" }}>
            <div className="reveal" style={{ maxWidth: 640, margin: "0 auto" }}>
              <div className="eyebrow">Exclusivo para lojistas</div>
              <h2 style={{ marginTop: 10 }}>Faça parte do atacado da Baiana.</h2>
              <p className="muted" style={{ marginTop: 14 }}>Lojas, revendedores e assistências técnicas. O cadastro leva poucos minutos.</p>
              <div className="row" style={{ justifyContent: "center", marginTop: 28 }}>
                <Link href="/cadastro" className="btn btn-primary">Solicitar cadastro</Link>
                <Link href="/entrar" className="btn btn-ghost">Entrar</Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
