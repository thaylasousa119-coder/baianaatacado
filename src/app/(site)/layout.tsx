import Link from "next/link";
import { Brand } from "@/components/Brand";
import { RevealObserver } from "@/components/Reveal";
import { TabBar } from "@/components/TabBar";
import { IconCart, IconInstagram, IconUser } from "@/components/icons";
import { currentCustomer } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatPhone } from "@/lib/br";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [customer, s] = await Promise.all([currentCustomer(), getSettings()]);
  const approved = customer?.status === "APPROVED";
  const cartCount = approved ? await db.cartItem.count({ where: { customerId: customer!.id } }) : 0;

  return (
    <div className={approved ? "has-tabbar" : undefined}>
      <div className="intro" aria-hidden>
        <div><span className="wordmark"><b>BAIANA CELULAR</b><span>ATACADO DIGITAL</span></span><div className="bar" /></div>
      </div>
      <header className="site-header">
        <div className="container">
          <Brand logoUrl={s.logoUrl} />
          <nav className="nav" aria-label="Principal">
            {approved ? (
              <>
                <Link href="/catalogo?dep=acessorios">Acessórios</Link>
                <Link href="/catalogo?dep=pecas">Peças e ferramentas</Link>
                <Link href="/catalogo?promo=1">Ofertas</Link>
                <Link href="/pedidos">Meus pedidos</Link>
              </>
            ) : (
              <>
                <Link href="/#departamentos">Departamentos</Link>
                <Link href="/#como-funciona">Como comprar</Link>
                <Link href="/#contato">Contato</Link>
              </>
            )}
          </nav>
          <div className="header-actions">
            {approved ? (
              <>
                <Link href="/carrinho" className="icon-btn cart-pill" aria-label={`Carrinho, ${cartCount} itens`}>
                  <IconCart />
                  {cartCount > 0 && <span className="count">{cartCount}</span>}
                </Link>
                <Link href="/conta" className="icon-btn" aria-label="Minha conta"><IconUser /></Link>
              </>
            ) : customer ? (
              <Link href="/conta/status" className="btn btn-ghost btn-sm">Meu cadastro</Link>
            ) : (
              <>
                <Link href="/entrar" className="btn btn-ghost btn-sm">Entrar</Link>
                <Link href="/cadastro" className="btn btn-primary btn-sm">Cadastre sua loja</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="site-footer" id="contato">
        <div className="container">
          <div className="cols">
            <div className="stack" style={{ ["--gap" as string]: "14px" }}>
              <Brand logoUrl={null} light />
              <p>Atacado para lojas, revendedores e assistências técnicas. Desde {s.foundedYear} em Mossoró, enviando para todo o Brasil.</p>
            </div>
            <div>
              <h4>Atendimento</h4>
              <p>Acessórios<br /><a href={`https://wa.me/55${s.whatsappAcessorios}`} target="_blank" rel="noopener">{formatPhone(s.whatsappAcessorios)}</a></p>
              <p style={{ marginTop: 10 }}>Peças e maquinários<br /><a href={`https://wa.me/55${s.whatsappPecas}`} target="_blank" rel="noopener">{formatPhone(s.whatsappPecas)}</a></p>
            </div>
            <div>
              <h4>Loja</h4>
              <p>{s.storeName}<br />{s.address}<br />{s.district}, {s.city}<br /><span className="muted">{s.reference}</span></p>
              {s.hours && <p style={{ marginTop: 10 }}>{s.hours}</p>}
            </div>
            <div>
              <h4>Baiana</h4>
              <p><a href={`https://instagram.com/${s.instagram}`} target="_blank" rel="noopener" className="row" style={{ gap: 6 }}><IconInstagram size={16} /> @{s.instagram}</a></p>
              <p style={{ marginTop: 10 }}><Link href="/termos">Termos de uso</Link></p>
              <p><Link href="/privacidade">Política de privacidade</Link></p>
            </div>
          </div>
          <div className="legal">
            <span>© {new Date().getFullYear()} Baiana Celular. Todos os direitos reservados.</span>
            <span>Mossoró–RN · Desde {s.foundedYear}</span>
          </div>
        </div>
      </footer>
      {approved && <TabBar cartCount={cartCount} />}
      <RevealObserver />
    </div>
  );
}
