#!/bin/sh
# Poiana Campina: porneste jocul pe calculatorul tau. Mac: dublu-click; Linux: ./porneste-jocul.command
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then exec python3 tools/server.py "$@"; fi
echo "Ai nevoie de Python 3. Pe Mac: xcode-select --install   Pe Linux: din managerul de pachete (python3)."
exit 1
