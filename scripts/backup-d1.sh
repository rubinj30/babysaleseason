#!/usr/bin/env bash
# Usage: scripts/backup-d1.sh [--from dump.json]   (see scripts/backup-d1.mjs)
set -euo pipefail
cd "$(dirname "$0")/.."
exec node scripts/backup-d1.mjs "$@"
