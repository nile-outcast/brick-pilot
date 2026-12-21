#!/bin/sh
# Reconnects the Android device over Wi-Fi and restores the Metro reverse tunnel.
# Wireless debugging picks a new random port every time the phone's Wi-Fi drops
# (screen lock, battery saver), so the current address is rediscovered on every
# run instead of being hardcoded.
#
# Discovery order:
#   1. adb's built-in mDNS (`adb mdns services`) — fastest, but its own resolver
#      often misses services that the system Bonjour does see.
#   2. dns-sd (macOS system Bonjour) — reliable fallback.
#   3. ADB_ADDRESS=ip:port — skip discovery entirely.
set -eu

METRO_PORT=${METRO_PORT:-8081}
SERVICE=_adb-tls-connect._tcp

adb_mdns_address() {
  adb mdns services 2>/dev/null |
    awk '/_adb-tls-connect\._tcp/ {print $3; exit}' || true
}

# Runs dns-sd for a few seconds, prints its output and stops it.
bonjour_probe() {
  out=$(mktemp)
  dns-sd "$@" >"$out" 2>&1 &
  probe_pid=$!
  sleep 4
  kill "$probe_pid" 2>/dev/null || true
  wait "$probe_pid" 2>/dev/null || true
  cat "$out"
  rm -f "$out"
}

bonjour_address() {
  instance=$(bonjour_probe -B "$SERVICE" |
    sed -n 's/.*_adb-tls-connect\._tcp\. *//p' | head -1)

  if [ -z "$instance" ]; then
    return 0
  fi

  # "Android.local.:44731 (interface 14)" -> "Android.local:44731"
  bonjour_probe -L "$instance" "$SERVICE" |
    sed -n 's/.*can be reached at \([^ ]*\) (interface.*/\1/p' |
    head -1 |
    sed 's/\.:\([0-9][0-9]*\)$/:\1/'
}

connected_devices() {
  adb devices 2>/dev/null | awk 'NR > 1 && $2 == "device" {print $1}' || true
}

# adb auto-connects the mDNS service under a second serial (adb-XXXX._adb-
# tls-connect._tcp) pointing at the same phone. With two entries for one device
# `adb reverse` fails with "more than one device", so drop the duplicate.
drop_duplicate() {
  for serial in $(connected_devices); do
    case "$serial" in
      adb-*._adb-tls-connect._tcp)
        echo "Dropping duplicate connection: $serial"
        adb disconnect "$serial" >/dev/null 2>&1 || true
        ;;
    esac
  done
}

restore_reverse() {
  serial=$1
  if adb -s "$serial" reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT" >/dev/null 2>&1; then
    echo "Metro tunnel is ready: tcp:$METRO_PORT -> tcp:$METRO_PORT"
  else
    echo "Failed to set up adb reverse on port $METRO_PORT" >&2
    exit 1
  fi
}

address=${ADB_ADDRESS:-}

if [ -z "$address" ]; then
  address=$(adb_mdns_address)
fi

if [ -z "$address" ] && command -v dns-sd >/dev/null 2>&1; then
  echo "adb mDNS found nothing, asking the system Bonjour..."
  address=$(bonjour_address)
fi

if [ -z "$address" ]; then
  echo "Device is not discoverable over mDNS." >&2
  echo "Enable wireless debugging on the phone and keep it in the same Wi-Fi network." >&2
  echo "Or pass the address explicitly: ADB_ADDRESS=ip:port npm run adb:connect" >&2
  exit 1
fi

echo "Found wireless debugging service at $address"

# drop a stale entry so adb does not keep an offline socket around
adb disconnect "$address" >/dev/null 2>&1 || true
adb connect "$address" || true

if [ -z "$(connected_devices)" ]; then
  echo "Failed to connect to $address" >&2
  echo "If the device was rebooted, pair it again: adb pair <ip:pairing-port> <code>" >&2
  exit 1
fi

drop_duplicate

serial=$(connected_devices | head -1)
echo "Connected device: $serial"
restore_reverse "$serial"
