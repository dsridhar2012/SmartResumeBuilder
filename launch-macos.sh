#!/bin/sh
set -e

PROJECT_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
LOG_DIR="${TMPDIR:-/tmp}/SmartResumeBuilder"
mkdir -p "$LOG_DIR"

if curl -fsS "http://127.0.0.1:5173/" >/dev/null 2>&1; then
  open "http://127.0.0.1:5173/"
  exit 0
fi

cd "$PROJECT_ROOT"

if [ -x "backend/.venv/bin/python" ]; then
  nohup backend/.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 \
    >"$LOG_DIR/backend.log" 2>&1 &
else
  nohup python3 -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 \
    >"$LOG_DIR/backend.log" 2>&1 &
fi

nohup sh -c 'cd "$1" && npm run dev -- --host 127.0.0.1' sh "$PROJECT_ROOT/frontend" \
  >"$LOG_DIR/frontend.log" 2>&1 &

for attempt in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:5173/" >/dev/null 2>&1; then
    open "http://127.0.0.1:5173/"
    exit 0
  fi
  sleep 1
done

osascript -e 'display alert "SmartResumeBuilder could not start" message "Check ~/Library/Logs or run ./setup.sh in the project folder." as critical'
exit 1
