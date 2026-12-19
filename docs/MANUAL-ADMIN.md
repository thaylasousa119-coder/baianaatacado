# Manual do painel administrativo

Endereço: `seudominio/painel` (não há link no site público). Cada pessoa tem login próprio.

## Papéis
| Papel | O que faz |
|---|---|
| **Master (Thayla)** | Tudo. Nunca perde acesso. Única que cria/edita outra conta Master e desliga o 2FA de outra pessoa. |
| **CEO / Gestão (Itamar)** | Tudo por padrão, exceto mexer em contas Master. |
| **Vendedor** | Vê lojistas, **cadastra e aprova lojistas**, vê pedidos e **cancela com justificativa**, vê produtos. Não edita produto, preço, não vê custo, não bloqueia, não mexe em equipe/configurações. |

Os acessos de cada pessoa podem ser ajustados um a um em **Equipe e acessos**. Toda permissão é conferida no servidor.

## Rotina
1. **Lojistas → Aguardando**: abra a ficha, confira os dados e clique em *Aprovar lojista*. Se o e-mail não estiver configurado, use o botão *WhatsApp do lojista* para avisar.
2. **Pedidos → Em aberto**: o pedido chega como *Pedido recebido* e o lojista é levado ao WhatsApp do departamento. Depois de combinar e **conferir o pagamento**, clique em *Pagamento confirmado* (só isso entra no faturamento). Avance para *Em separação* → *Disponível para retirada* (o botão de WhatsApp já sai com a mensagem de pronto) → *Retirado/Concluído*.
3. **Cancelar**: sempre com justificativa; o estoque volta sozinho.
4. **Bloquear lojista**: na ficha, *Bloquear compras* com justificativa. Ele perde o acesso na hora.

## Produtos
- *Novo produto*: nome, departamento, categoria, marca, compatibilidade (entra na busca). Em **Variações**, cada linha é um SKU (modelo + cor) com preço de atacado, promoção, custo (só gestão vê), estoque e mínimo de alerta.
- *Gerar várias variações de uma vez*: digite os modelos e as cores separados por vírgula.
- *Preços por quantidade*: `10:17,90; 50:16,50`.
- Fotos: depois de salvar, envie várias pela galeria ou tire na hora pela câmera do celular. Defina a principal e a ordem.
- *Duplicar produto* cria uma cópia em rascunho com estoque zerado.
- Situação: **Rascunho** (não aparece), **Publicado**, **Oculto**. Marque *Mostrar na vitrine pública* para aparecer (sem preço) na página inicial.

## Banners e campanhas
Envie foto ou vídeo (MP4 até 80 MB), opcionalmente uma versão vertical para celular, título, botão e datas de início/fim. Vários banners se alternam; o vídeo roda sem som.

## Configurações
Logo oficial, textos da página inicial, endereço, horário, WhatsApps dos departamentos, exigência de CPF/CNPJ, valor mínimo por pedido, quem recebe alertas e regras de bloqueio de login (padrão: 5 tentativas → 15 minutos).

## Auditoria
Mostra quem entrou, aprovou, mudou preço, cancelou etc., com antes/depois. Ninguém consegue editar ou apagar (bloqueado no banco). *Verificar integridade* confere a corrente de registros.
