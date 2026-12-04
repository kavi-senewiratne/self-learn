#!/usr/bin/env bash
# Startet den Kurs lokal: python3 -m http.server auf Port 8765 und öffnet die Startseite.
# Grund: Über http://localhost laden YouTube-Einbettungen zuverlässig; aus file:// liefert YouTube oft "Fehler 153".
set -euo pipefail
cd "$(dirname "$0")"
PORT=8765
URL="http://localhost:$PORT/index.html"
if ! (command -v ss >/dev/null && ss -ltn 2>/dev/null | grep -q ":$PORT "); then
  python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
  echo "Server gestartet (PID $!) auf $URL"
  sleep 0.5
else
  echo "Port $PORT ist schon belegt, nutze den laufenden Server: $URL"
fi
if command -v xdg-open >/dev/null; then xdg-open "$URL" >/dev/null 2>&1 || true
elif command -v open >/dev/null; then open "$URL"
else echo "Bitte im Browser öffnen: $URL"; fi
