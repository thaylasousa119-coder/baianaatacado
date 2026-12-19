#!/bin/sh
# Backup diário do banco e das fotos. Agende no cron da VPS:
#   15 3 * * * /opt/baiana-atacado/deploy/backup.sh >> /var/log/baiana-backup.log 2>&1
# Guarda 14 dias. Copie a pasta de backups para fora da VPS (Google Drive, outro servidor) periodicamente.
set -e
cd "$(dirname "$0")/.."
DEST=${BACKUP_DIR:-/var/backups/baiana-atacado}
mkdir -p "$DEST"
STAMP=$(date +%Y%m%d-%H%M)
docker compose exec -T db pg_dump -U baiana -d baiana -Fc > "$DEST/db-$STAMP.dump"
docker run --rm -v baiana-atacado_uploads:/u -v "$DEST":/b alpine tar czf "/b/uploads-$STAMP.tgz" -C /u .
find "$DEST" -type f -mtime +14 -delete
echo "[$STAMP] backup ok"
