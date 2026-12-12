#!/bin/zsh

# sudo tmutil setdestination "smb://username:password@ip-address/Time%20Machine"
# sudo tmutil enable && tmutil startbackup

set -euo pipefail

# --- Configuration ---
readonly SMB_USERNAME="your_username"   # UPDATE
readonly SMB_PASSWORD="your_password"   # UPDATE
readonly SERVER_IP="10.0.0.1"           # UPDATE
readonly SHARE_NAME="Time Machine"      # UPDATE
readonly SMB_PORT=445
readonly CONNECT_TIMEOUT=3

# --- URL Encoding Helper (Percent-encodes special characters in user/pass/share) ---
url_encode() {
    local input="$1"
    LC_ALL=C awk -v str="$input" '
    BEGIN {
        for (i = 0; i < 256; i++) {
            ord[sprintf("%c", i)] = i
        }
        out = ""
        for (i = 1; i <= length(str); i++) {
            c = substr(str, i, 1)
            if (c ~ /^[A-Za-z0-9._~-]$/) {
                out = out c
            } else {
                out = out sprintf("%%%02X", ord[c])
            }
        }
        print out
    }'
}

# --- Validation ---
if [[ -z "$SMB_USERNAME" || -z "$SMB_PASSWORD" || -z "$SERVER_IP" || -z "$SHARE_NAME" ]]; then
    print -u2 "Error: SMB_USERNAME, SMB_PASSWORD, SERVER_IP, and SHARE_NAME must all be set."
    exit 1
fi

if ! /usr/bin/nc -z -G "$CONNECT_TIMEOUT" "$SERVER_IP" "$SMB_PORT" >/dev/null 2>&1; then
    print -u2 "Error: SMB port ${SMB_PORT} on ${SERVER_IP} is unreachable."
    exit 1
fi

# --- Build SMB URI and Configure Time Machine ---
readonly ENCODED_USER="$(url_encode "$SMB_USERNAME")"
readonly ENCODED_PASS="$(url_encode "$SMB_PASSWORD")"
readonly ENCODED_SHARE="$(url_encode "$SHARE_NAME")"
readonly SMB_URI="smb://${ENCODED_USER}:${ENCODED_PASS}@${SERVER_IP}/${ENCODED_SHARE}"

print "SMB_URI: '${SMB_URI}'"

print "Configuring Time Machine destination..."
/usr/bin/sudo /usr/bin/tmutil setdestination "$SMB_URI"

print "Enabling automatic Time Machine backups..."
/usr/bin/sudo /usr/bin/tmutil enable

print "Done. Active Time Machine destination:"
/usr/bin/tmutil destinationinfo