#!/bin/sh
set -e
echo "[baiana] aplicando migrações do banco…"
node node_modules/prisma/build/index.js migrate deploy
echo "[baiana] garantindo categorias iniciais…"
node node_modules/tsx/dist/cli.mjs prisma/seed.ts || echo "[baiana] seed falhou (seguindo)"
echo "[baiana] iniciando"
exec node server.js
