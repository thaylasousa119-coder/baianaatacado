import Link from "next/link";
import { HeroCarousel, type Slide } from "@/components/HeroCarousel";
import { CategoryGlyph } from "@/components/CategoryGlyph";
import { ProductCard } from "@/components/ProductCard";
import { IconArrow } from "@/components/icons";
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
      <section className={`hero2${slides.length ? " has-media" : ""}`}>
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

      {/* 2. Dois departamentos, com foto quando houver. */}
      <section className="section" id="departamentos">
        <div className="container">
          <h2 className="title-xl reveal">Dois departamentos.<br /><span className="soft">Um só padrão.</span></h2>
          <div className="tiles">
            <Link href={go("/catalogo?dep=acessorios")} className={`tile reveal${s.deptImageAcessorios ? " photo" : ""}`}>
              {s.deptImageAcessorios && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.deptImageAcessorios} alt="" loading="lazy" />}
              <div className="tile-text">
                <h3>Acessórios</h3>
                <p>Capas premium, películas, carregadores e cabos. Linha Apple é o nosso forte.</p>
                <span className="tile-go">Explorar <IconArrow size={16} /></span>
              </div>
              {!s.deptImageAcessorios && <CategoryGlyph slug="capas" className="tile-glyph" />}
            </Link>
            <Link href={go("/catalogo?dep=pecas")} className={`tile dark reveal d1${s.deptImagePecas ? " photo" : ""}`}>
              {s.deptImagePecas && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.deptImagePecas} alt="" loading="lazy" />}
              <div className="tile-text">
                <h3>Peças e ferramentas</h3>
                <p>Telas, baterias, conectores e equipamentos para a sua assistência técnica.</p>
                <span className="tile-go">Explorar <IconArrow size={16} /></span>
              </div>
              {!s.deptImagePecas && <CategoryGlyph slug="telas" className="tile-glyph" />}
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
            <div className="reveal"><b>{years} anos</b><span>de balcão em Mossoró, desde {s.foundedYear}.</span></div>
            <div className="reveal d1"><b>Brasil inteiro</b><span>Enviamos para todos os estados.</span></div>
            <div className="reveal d2"><b>Linha Apple</b><span>Nossa especialidade, com curadoria de verdade.</span></div>
          </div>
        </div>
      </section>

      {/* 6. Como comprar, em três passos curtos. */}
      <section className="section" id="como-funciona">
        <div className="container">
          <h2 className="title-xl reveal" style={{ textAlign: "center" }}>Simples assim.</h2>
          <ol className="steps2">
            <li className="reveal"><span>1</span><h3>Cadastre sua loja</h3><p>Nossa equipe confere e libera o seu acesso.</p></li>
            <li className="reveal d1"><span>2</span><h3>Monte o pedido</h3><p>Preço de atacado e estoque real.</p></li>
            <li className="reveal d2"><span>3</span><h3>Finalize no WhatsApp</h3><p>Pagamento e entrega com o nosso time.</p></li>
          </ol>
        </div>
      </section>

      {!approved && (
        <section className="cta-band">
          <div className="container reveal">
            <h2>Sua loja merece um fornecedor à altura.</h2>
            <Link href="/cadastro" className="btn btn-light btn-lg">Fazer meu cadastro</Link>
          </div>
        </section>
      )}
    </>
  );
}
