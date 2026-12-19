# Baiana Celular Atacado Digital

Plataforma B2B própria da Baiana Celular (Mossoró–RN, desde 2013) para lojistas, revendedores e assistências técnicas.

**Fase 1 — núcleo de vendas.** Página institucional com banner de campanha (foto ou vídeo), cadastro e aprovação de lojistas, catálogo com busca e compra rápida, carrinhos separados por departamento, pedido gravado no banco e enviado ao WhatsApp certo, e painel administrativo com dashboard, CRM de lojistas, pedidos, produtos/fotos/estoque, banners, equipe com permissões, configurações e auditoria.

## Tecnologia
- Next.js 16 (App Router, server actions) + React 19 + TypeScript
- PostgreSQL 16 + Prisma 6 (migrações versionadas em `prisma/migrations`)
- Sem serviços pagos obrigatórios. E-mail (SMTP) e WhatsApp Cloud API são opcionais e o sistema nunca finge envio.

## Rodar localmente
```bash
cp .env.example .env          # ajuste DATABASE_URL
npm ci
npx prisma migrate deploy
npm run db:seed                # categorias iniciais (SEED_DEMO=1 adiciona produtos [DEMO] só para teste)
npm run admin:create           # cria a conta Master pelo terminal
npm run dev                    # http://localhost:8080  ·  painel em /painel
```

## Documentação
- [Implantação na VPS](docs/IMPLANTACAO.md)
- [Manual do painel administrativo](docs/MANUAL-ADMIN.md)
- [Relatório de testes](docs/TESTES.md)
- [Pendências e dependências externas](docs/PENDENCIAS.md)

## Estrutura
```
prisma/            modelo de dados, migrações, seed
src/app/(site)     site público e área do lojista
src/app/painel     painel administrativo (autenticação própria)
src/lib            regras de negócio: auth, permissões, pedidos, estoque, auditoria, uploads
deploy/            Docker, Nginx, backup
tests/             testes unitários e de banco (vitest)
```
