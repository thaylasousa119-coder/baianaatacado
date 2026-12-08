# Relatório de testes — Fase 1 (08/12/2026)

Ambiente: PostgreSQL 16 local, build de produção do Next.js (`next build` + servidor standalone), Chromium via Playwright.

## Automáticos (`npm test`) — 20 de 20 passando
- CPF/CNPJ, WhatsApp, formatação.
- TOTP: vetor oficial da RFC 6238 e verificação.
- Preço: atacado, faixa por quantidade, promoção dentro e fora da validade, leitura de valores em reais.
- Permissões: vendedor aprova/cancela mas não altera preço nem vê custo; ajustes individuais; Master não perde acesso.
- **Banco real**: 3 pedidos simultâneos disputando 5 unidades → só 1 passa, estoque fica 2 (sem venda duplicada); número `AC-000001`; preço gravado no pedido; cancelamento exige justificativa e devolve estoque; lojista não aprovado não fecha pedido; banco recusa estoque negativo; busca por “iphone 15 azul” e com erro de digitação; auditoria encadeada e bloqueada para UPDATE/DELETE.

## Fluxo completo no navegador
| Passo | Resultado |
|---|---|
| Cadastro de lojista com CPF válido | ok → “Aguardando aprovação” |
| Lojista não aprovado abre /catalogo | redirecionado, sem preços |
| Vendedor entra no painel e aprova | ok |
| Vendedor abre criar produto / equipe | “Sem permissão” |
| Busca “a15 rosa” e “tela iphne 13” (erro) | encontrou os produtos certos |
| Compra rápida: 3 linhas de uma vez | “3 itens adicionados” |
| Carrinhos separados Acessórios / Peças | ok |
| Checkout com retirada por táxi | pedido AC-000001 gravado; link do WhatsApp (84) 98133-1277 com itens, total e “Taxista João” |
| Carrinho de peças após pedido de acessórios | continua intacto |
| Master: dashboard, pagamento confirmado, cancelamento | ok; estoque devolvido; auditoria íntegra |
| Visitante: HTML da home contém “R$”? | não |
| Visitante abre URL de pedido | redirecionado ao login |
| Upload de banner e foto de produto; alteração de preço | ok; preço registrado na auditoria |
| Largura em iPhone (390px): home, catálogo rápido, carrinho, pedidos, conta, painel | nada estoura a tela |

## Não testado nesta etapa
- Envio real de e-mail e WhatsApp API (sem credenciais).
- Imagem Docker (o ambiente de desenvolvimento não tem Docker ativo). O servidor standalone que a imagem usa foi testado.
- Restauração de backup na VPS.
- Dispositivos físicos (testado por emulação de viewport).
