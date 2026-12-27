#!/bin/zsh
set -eo pipefail
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
exec ./node_modules/.bin/tsx scripts/inbox/start.ts --lan
