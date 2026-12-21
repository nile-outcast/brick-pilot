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

online_serials() {
  adb devices 2>/dev/null | awk 'NR > 1 && $2 == "device" {print $1}' || true
}

offline_serials() {
  adb devices 2>/dev/null | awk 'NR > 1 && $2 == "offline" {print $1}' || true
}

device_serial() {
  adb -s "$1" shell getprop ro.serialno 2>/dev/null | tr -d '\r' || true
}

# Several adb entries can point at the same phone at once: the mDNS service is
# auto-connected under `adb-XXXX._adb-tls-connect._tcp`, and a leftover `tcpip 5555`
# entry may still be alive. With more than one entry `adb reverse` fails with
# "more than one device", so keep only the serial we just connected to.
drop_same_device() {
  keep=$1
  keep_id=$(device_serial "$keep")

  for serial in $(online_serials); do
    [ "$serial" = "$keep" ] && continue

    drop=no
    case "$serial" in
      adb-*._adb-tls-connect._tcp) drop=yes ;;
      *)
        if [ -n "$keep_id" ] && [ "$(device_serial "$serial")" = "$keep_id" ]; then
          drop=yes
        fi
        ;;
    esac

    if [ "$drop" = yes ]; then
      echo "Dropping duplicate connection: $serial"
      adb disconnect "$serial" >/dev/null 2>&1 || true
    fi
  done
}

# Entries left over from previous ports stay "offline" forever; drop them too.
drop_offline() {
  for serial in $(offline_serials); do
    echo "Dropping stale offline connection: $serial"
    adb disconnect "$serial" >/dev/null 2>&1 || true
  done
}

restore_reverse() {
  if adb -s "$1" reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT" >/dev/null 2>&1; then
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

if [ -z "$(online_serials)" ]; then
  echo "Failed to connect to $address" >&2
  echo "If the device was rebooted, pair it again: adb pair <ip:pairing-port> <code>" >&2
  exit 1
fi

drop_offline
drop_same_device "$address"

serial=$address
if ! online_serials | grep -Fx "$address" >/dev/null 2>&1; then
  # adb reconnected under its own mDNS serial instead of the ip:port we asked for
  serial=$(online_serials | head -1)
fi

echo "Connected device: $serial"
restore_reverse "$serial"
