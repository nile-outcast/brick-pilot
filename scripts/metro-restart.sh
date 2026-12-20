#!/bin/sh
# Restarts the Metro dev server: frees the dev-server port, then starts Metro
# in the current terminal so the interactive key bindings stay available.
set -eu

PORT=8081

pids=$(lsof -ti tcp:"$PORT" 2>/dev/null || true)

if [ -n "$pids" ]; then
  echo "Port $PORT is busy (pids: $pids), stopping the old Metro..."
  echo "$pids" | xargs kill 2>/dev/null || true

  # give the old server a moment to shut down
  i=0
  while [ "$i" -lt 10 ]; do
    sleep 0.5
    pids=$(lsof -ti tcp:"$PORT" 2>/dev/null || true)
    [ -z "$pids" ] && break
    i=$((i + 1))
  done

  if [ -n "$pids" ]; then
    echo "Force killing pids: $pids"
    echo "$pids" | xargs kill -9 2>/dev/null || true
    sleep 1
  fi
fi

if [ -n "$(lsof -ti tcp:"$PORT" 2>/dev/null || true)" ]; then
  echo "Failed to free port $PORT" >&2
  exit 1
fi

echo "Port $PORT is free, starting Metro..."
exec npx react-native start "$@"
