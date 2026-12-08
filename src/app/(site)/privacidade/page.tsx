import { getSettings } from "@/lib/settings";
export const metadata = { title: "Política de privacidade" };

export default async function Privacidade() {
  const s = await getSettings();
  return (
    <article className="container stack" style={{ paddingTop: 40, paddingBottom: 80, maxWidth: 760, ["--gap" as string]: "16px" }}>
      <div className="eyebrow">Versão inicial — sujeita a revisão jurídica</div>
      <h1 style={{ fontSize: "2rem" }}>Política de privacidade</h1>
      <p>A {s.brandName} trata dados pessoais conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      <h3>Quais dados coletamos</h3>
      <p>Nome do responsável, nome da loja, e-mail, WhatsApp, CPF ou CNPJ, endereço e o histórico de pedidos. Também registramos data, hora e endereço IP de acessos, por segurança.</p>
      <h3>Para que usamos</h3>
      <p>Para analisar o cadastro, liberar o acesso ao atacado, registrar e atender pedidos, prevenir fraudes e cumprir obrigações legais. Comunicações de ofertas só são enviadas com o seu consentimento, que pode ser retirado a qualquer momento na sua conta.</p>
      <h3>Compartilhamento</h3>
      <p>Não vendemos seus dados. Eles são acessados apenas pela equipe autorizada da {s.brandName}, conforme o nível de permissão de cada pessoa, e por prestadores necessários à operação (hospedagem e envio de mensagens).</p>
      <h3>Segurança</h3>
      <p>Senhas são guardadas de forma criptografada (hash) e nunca ficam visíveis para a equipe. O acesso administrativo é individual, registrado em auditoria e protegido por verificação em duas etapas.</p>
      <h3>Seus direitos</h3>
      <p>Você pode pedir acesso, correção ou exclusão dos seus dados pelo atendimento. Alguns dados de pedidos precisam ser mantidos pelo prazo exigido em lei.</p>
    </article>
  );
}
