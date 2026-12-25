#!/usr/bin/env sh
# Nightly backup of the database and uploaded photos.
#
#   crontab -e
#   30 3 * * * cd /opt/bachelornest/deploy && ./backup.sh >> backups/backup.log 2>&1
#
# Copy the backups/ folder OFF the server too (e.g. rclone to Google Drive / Backblaze B2) —
# a backup on the same disk doesn't survive losing the server.
set -eu

cd "$(dirname "$0")"
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%Y-%m-%d_%H%M)"
mkdir -p backups

# shellcheck disable=SC1091
. ./.env

echo "[$STAMP] database..."
docker compose exec -T db sh -c \
  "mariadb-dump -u root -p\"\$MARIADB_ROOT_PASSWORD\" --single-transaction --routines --triggers bachelornest" \
  | gzip > "backups/db_$STAMP.sql.gz"

echo "[$STAMP] uploads..."
docker compose run --rm --no-deps -v "$(pwd)/backups:/backup" --entrypoint sh api \
  -c "tar -czf /backup/uploads_$STAMP.tar.gz -C /data uploads"

echo "[$STAMP] removing backups older than $KEEP_DAYS days..."
find backups -name 'db_*.sql.gz' -mtime +"$KEEP_DAYS" -delete
find backups -name 'uploads_*.tar.gz' -mtime +"$KEEP_DAYS" -delete

echo "[$STAMP] done: $(du -sh backups | cut -f1) in backups/"

# Restore:
#   gunzip -c backups/db_XXXX.sql.gz | docker compose exec -T db sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" bachelornest'
#   docker compose run --rm --no-deps -v "$(pwd)/backups:/backup" --entrypoint sh api -c "tar -xzf /backup/uploads_XXXX.tar.gz -C /data"
