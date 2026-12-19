# Implantação (VPS Hostinger, Ubuntu 24.04)

> Escrito para a VPS que já roda a LIVOO. O atacado fica **isolado** em containers próprios (app + banco), numa porta interna própria (127.0.0.1:3100), e não toca nos arquivos nem no banco da LIVOO. Mesmo assim, faça um backup/snapshot da VPS antes do primeiro deploy.

## 1. Pré-requisitos (uma vez)
```bash
# Docker
curl -fsSL https://get.docker.com | sh
# Nginx e certificado (se a VPS ainda não tiver)
apt install -y nginx certbot python3-certbot-nginx
```
Aponte o domínio (ex.: `atacado.seudominio.com.br`) para o IP da VPS (registro A).

## 2. Código e segredos
```bash
mkdir -p /opt && cd /opt
git clone https://github.com/thaylasousa119-coder/baianaatacado.git baiana-atacado
cd baiana-atacado
cp .env.production.example .env.production
nano .env.production         # POSTGRES_PASSWORD (openssl rand -base64 32), APP_URL, SMTP...
chmod 600 .env.production
```

## 3. Subir
```bash
docker compose --env-file .env.production up -d --build
docker compose logs -f app    # deve mostrar "aplicando migrações" e "iniciando"
```

## 4. Nginx + HTTPS
```bash
cp deploy/nginx-atacado.conf /etc/nginx/sites-available/atacado
nano /etc/nginx/sites-available/atacado      # troque o domínio
ln -s /etc/nginx/sites-available/atacado /etc/nginx/sites-enabled/atacado
nginx -t && systemctl reload nginx
certbot --nginx -d atacado.seudominio.com.br
```

## 5. Contas administrativas (procedimento seguro)
Não existe senha fixa no código. Cada CEO cria a própria conta pelo terminal da VPS:
```bash
docker compose exec app node node_modules/tsx/dist/cli.mjs scripts/create-admin.ts
# Thayla → papel MASTER · Itamar → papel MANAGER
```
No primeiro acesso a `/painel`, cada um ativa a verificação em duas etapas em **Minha segurança**. Vendedores são criados pelo painel (Equipe e acessos).

**Recuperar acesso de um CEO** (perdeu senha ou celular do 2FA): quem tem acesso SSH à VPS roda o mesmo comando com o mesmo e-mail. Ele redefine a senha, desliga o 2FA e encerra as sessões; fica registrado na auditoria o próximo login.

## 6. Backups
```bash
crontab -e
15 3 * * * /opt/baiana-atacado/deploy/backup.sh >> /var/log/baiana-backup.log 2>&1
```
Restaurar banco: `docker compose exec -T db pg_restore -U baiana -d baiana --clean < /var/backups/baiana-atacado/db-AAAAMMDD-HHMM.dump`

## 7. Atualizar e voltar versão
```bash
cd /opt/baiana-atacado
git pull && docker compose --env-file .env.production up -d --build     # atualizar
git checkout <commit-anterior> && docker compose --env-file .env.production up -d --build   # rollback
```
Migrações de banco só adicionam estrutura; antes de atualizar, rode o backup manualmente.

## Ambientes
Recomendado: um segundo diretório `/opt/baiana-atacado-homolog` com outra porta (3101) e outro subdomínio para testar antes de produção.
