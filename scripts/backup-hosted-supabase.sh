#!/usr/bin/env bash
# Encrypted backup of the hosted Supabase database (Phase 2D, #75).
# Runbook: docs/BACKUP_AND_RECOVERY.md. This script never contains secrets:
#   DATABASE_URL          Postgres connection string (Supabase dashboard ->
#                         Project Settings -> Database; use the session pooler
#                         or direct connection, not the transaction pooler)
#   BACKUP_PASSPHRASE     Symmetric encryption passphrase (store in the
#                         owner's password manager, never in this repo)
#   BACKUP_DIR            Output directory (default: ./backups, git-ignored
#                         by the operator; do not commit dumps)
# Requires: pg_dump (matching major version), gpg, sha256sum.
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL to the hosted Postgres connection string}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE for symmetric encryption}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR"

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
dump="$BACKUP_DIR/qiraathub-${stamp}.dump"
encrypted="${dump}.gpg"

# Custom format (-Fc) so pg_restore can do selective/parallel restore.
pg_dump --format=custom --no-owner --no-privileges --file="$dump" "$DATABASE_URL"

gpg --batch --yes --symmetric --cipher-algo AES256 \
  --passphrase "$BACKUP_PASSPHRASE" --output "$encrypted" "$dump"
rm -f "$dump"
sha256sum "$encrypted" > "${encrypted}.sha256"

echo "Backup written: $encrypted"
echo "Checksum:       ${encrypted}.sha256"
echo "Next: copy both files off this machine (owner storage), then record the"
echo "backup in docs/BACKUP_AND_RECOVERY.md drill/backup log."
