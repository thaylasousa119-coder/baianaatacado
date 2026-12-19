import { getSettings } from "@/lib/settings";
export const metadata = { title: "Termos de uso" };

export default async function Termos() {
  const s = await getSettings();
  return (
    <article className="container stack" style={{ paddingTop: 40, paddingBottom: 80, maxWidth: 760, ["--gap" as string]: "16px" }}>
      <div className="eyebrow">Versão inicial — sujeita a revisão jurídica</div>
      <h1 style={{ fontSize: "2rem" }}>Termos de uso</h1>
      <p>Estes termos regem o uso da plataforma de atacado da {s.brandName}, destinada exclusivamente a lojistas, revendedores e assistências técnicas.</p>
      <h3>1. Acesso</h3>
      <p>O cadastro é analisado pela nossa equipe. Preços, estoque e pedidos ficam disponíveis apenas para cadastros aprovados. Podemos recusar, suspender ou bloquear acessos que não atendam aos critérios comerciais ou que façam uso indevido da plataforma.</p>
      <h3>2. Conta</h3>
      <p>O lojista é responsável pela veracidade dos dados e pela guarda da senha. O acesso é individual e não deve ser compartilhado.</p>
      <h3>3. Pedidos e pagamento</h3>
      <p>O pedido feito na plataforma é uma solicitação. Ele é confirmado pelo atendimento do departamento pelo WhatsApp, onde são combinados pagamento, frete e retirada. Um pedido só é considerado pago após a confirmação da nossa equipe. Preços e disponibilidade são conferidos no momento do pedido e podem mudar sem aviso até a confirmação.</p>
      <h3>4. Envio e retirada</h3>
      <p>Enviamos para todo o Brasil, com frete e prazo combinados no atendimento. O pedido também pode ser retirado na loja ({s.storeName}, {s.address}, {s.district}, {s.city}), pelo próprio lojista ou por quem ele indicar no pedido.</p>
      <h3>5. Garantia e trocas</h3>
      <p>As condições de garantia de cada produto são informadas na página do produto e confirmadas no atendimento.</p>
      <h3>6. Contato</h3>
      <p>Dúvidas: WhatsApp de acessórios ou de peças, informados no rodapé.</p>
    </article>
  );
}
