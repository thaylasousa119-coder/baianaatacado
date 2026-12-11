import Link from "next/link";
import { HeroCarousel, type Slide } from "@/components/HeroCarousel";
import { CategoryGlyph } from "@/components/CategoryGlyph";
import { ProductCard } from "@/components/ProductCard";
import { IconArrow, IconCart, IconChat, IconClock, IconStar, IconTruck, IconUser } from "@/components/icons";
import { AccessoryScene } from "@/components/AccessoryScene";
import { ExplodedPhone } from "@/components/ExplodedPhone";
import { CountUp } from "@/components/CountUp";
import { currentCustomer } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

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
    db.category.findMany({ where: { parentId: null, hidden: false }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, department: true, imageUrl: true } }),
    // Vitrine pública: só produtos marcados para a vitrine. Nenhum preço ou estoque sai daqui.
    db.product.findMany({
      where: { status: "ACTIVE", showcase: true },
      select: { slug: true, name: true, brand: true, isNew: true, images: { orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }], take: 4, select: { url: true } } },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
  ]);
  const approved = customer?.status === "APPROVED";
  const years = now.getFullYear() - s.foundedYear;
  const slides: Slide[] = banners.map((b) => ({ id: b.id, mediaType: b.mediaType, mediaUrl: b.mediaUrl, mobileMediaUrl: b.mobileMediaUrl, title: b.title }));
  const lead = banners[0];
  const go = (path: string) => (approved ? path : "/cadastro");
  const marquee = cats.map((c) => c.name);

  return (
    <>
      {/* 1. Abertura: uma frase, uma ação. */}
      <section className={`hero2 grid-dark${slides.length ? " has-media" : ""}`}>
        {slides.length ? <HeroCarousel slides={slides} /> : <div className="aurora" aria-hidden><i /><i /><i /></div>}
        <div className="container hero2-inner">
          <p className="hero2-kicker fade-up">Atacado para lojistas · Desde {s.foundedYear}</p>
          <h1 className="fade-up d1">{lead?.title || s.heroHeadline}</h1>
          <p className="hero2-sub fade-up d2">{lead?.subtitle || s.heroText}</p>
          <div className="hero2-cta fade-up d3">
            {approved ? (
              <Link href="/catalogo" className="btn btn-light btn-lg">Abrir catálogo</Link>
            ) : (
              <>
                <Link href={lead?.ctaUrl || "/cadastro"} className="btn btn-primary btn-lg">{lead?.ctaLabel || "Quero comprar no atacado"}</Link>
                <Link href="/entrar" className="link-light">Já tenho cadastro <IconArrow size={16} /></Link>
              </>
            )}
          </div>
        </div>
        {marquee.length > 0 && (
          <div className="marquee" aria-hidden>
            <div className="marquee-track">
              {[...marquee, ...marquee].map((n, i) => <span key={i}>{n}</span>)}
            </div>
          </div>
        )}
      </section>

      {/* 2. Dois departamentos: cenas animadas no lugar de texto (foto real substitui, se enviada). */}
      <section className="section grid-bg" id="departamentos">
        <div className="container">
          <h2 className="title-xl reveal">Dois departamentos.<br /><span className="soft">Um só padrão.</span></h2>
          <div className="tiles">
            <Link href={go("/catalogo?dep=acessorios")} className={`tile tile-scene reveal${s.deptImageAcessorios ? " photo" : ""}`}>
              {s.deptImageAcessorios && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.deptImageAcessorios} alt="" loading="lazy" />}
              <div className="tile-text">
                <h3>Acessórios</h3>
                <ul className="tile-chips"><li>Capas</li><li>Películas</li><li>Carregadores</li><li>Cabos</li></ul>
                <span className="tile-go">Explorar <IconArrow size={16} /></span>
              </div>
              {!s.deptImageAcessorios && <AccessoryScene />}
            </Link>
            <Link href={go("/catalogo?dep=pecas")} className={`tile tile-scene dark reveal d1${s.deptImagePecas ? " photo" : ""}`}>
              {s.deptImagePecas && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.deptImagePecas} alt="" loading="lazy" />}
              <div className="tile-text">
                <h3>Peças e ferramentas</h3>
                <ul className="tile-chips"><li>Telas</li><li>Baterias</li><li>Placas</li><li>Ferramentas</li></ul>
                <span className="tile-go">Explorar <IconArrow size={16} /></span>
              </div>
              {!s.deptImagePecas && <ExplodedPhone />}
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Categorias: o lojista vai direto ao que procura. */}
      {cats.length > 0 && (
        <section className="section tight" aria-label="Categorias">
          <div className="container">
            <div className="rail-head reveal">
              <h2 className="title-md">Encontre pelo que você vende.</h2>
            </div>
          </div>
          <div className="rail reveal">
            {cats.map((c) => (
              <Link key={c.id} href={go(`/catalogo?dep=${c.department === "ACESSORIOS" ? "acessorios" : "pecas"}&cat=${c.slug}`)} className="rail-item">
                <span className="rail-media">
                  {c.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.imageUrl} alt="" loading="lazy" /> : <CategoryGlyph slug={c.slug} />}
                </span>
                <span className="rail-name">{c.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4. Vitrine pública (sem preço). */}
      {showcase.length > 0 && (
        <section className="section paper">
          <div className="container">
            <div className="rail-head reveal">
              <h2 className="title-md">Chegou na Baiana.</h2>
              <Link href={go("/catalogo")} className="link-blue">{approved ? "Ver catálogo" : "Ver preços"} <IconArrow size={16} /></Link>
            </div>
            <div className="grid grid-4">
              {showcase.map((p, i) => (
                <div key={p.slug} className={`reveal d${i % 4}`}>
                  <ProductCard p={{ slug: p.slug, name: p.name, brand: p.brand, isNew: p.isNew, images: p.images.map((x) => x.url) }} href={approved ? `/produto/${p.slug}` : undefined} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Prova de marca em três números. */}
      <section className="section proof" id="sobre">
        <div className="container">
          <div className="proof-grid">
            <div className="reveal"><i className="proof-ico"><IconClock size={26} /></i><b><CountUp to={years} /> anos</b><span>de balcão em Mossoró</span></div>
            <div className="reveal d1"><i className="proof-ico"><IconTruck size={26} /></i><b>Brasil inteiro</b><span>enviamos para todos os estados</span></div>
            <div className="reveal d2"><i className="proof-ico"><IconStar size={26} /></i><b>Linha Apple</b><span>nossa especialidade</span></div>
          </div>
        </div>
      </section>

      {/* 6. Como comprar, em três passos curtos. */}
      <section className="section grid-bg" id="como-funciona">
        <div className="container">
          <h2 className="title-xl reveal" style={{ textAlign: "center" }}>Simples assim.</h2>
          <ol className="steps2">
            <li className="reveal"><span className="step-ico"><IconUser size={26} /></span><small>1</small><h3>Cadastre sua loja</h3></li>
            <li className="reveal d1"><span className="step-ico"><IconCart size={26} /></span><small>2</small><h3>Monte o pedido</h3></li>
            <li className="reveal d2"><span className="step-ico wa"><IconChat size={26} /></span><small>3</small><h3>Finalize no WhatsApp</h3></li>
          </ol>
        </div>
      </section>

      {!approved && (
        <section className="cta-band">
          <div className="container reveal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="mascot"><img src="/mascote.webp" alt="Mascote da Baiana Celular" width={112} height={112} loading="lazy" /><i aria-hidden>👋</i></span>
            <h2>Sua loja merece um fornecedor à altura.</h2>
            <Link href="/cadastro" className="btn btn-light btn-lg">Fazer meu cadastro</Link>
          </div>
        </section>
      )}
    </>
  );
}
