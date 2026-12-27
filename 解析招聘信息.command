#!/bin/zsh
set -eo pipefail
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
message="$(pbpaste -Prefer txt)"
parse_args=(--open)
if [[ "$message" == *https://* && -t 0 ]]; then
  echo '检测到链接。输入 y 并回车可以读取公众号和站内已有来源的网页。直接回车只解析文字。'
  read -r answer
  if [[ "$answer" == [yY] ]]; then
    parse_args+=(--fetch)
  fi
fi
printf '%s\n' "$message" | npm run parse:jobs -- "${parse_args[@]}"
