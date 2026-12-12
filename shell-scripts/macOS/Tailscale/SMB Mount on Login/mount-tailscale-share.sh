#!/bin/zsh

# NOTE: Time Machine - This is *not* a recommended way to setup a Time Machine SMB share because Time Machine can handle SMB connections on it's own, so it may conflict with this LaunchAgent script, refer to `/shell-scripts/macOS/Time Machine/manual-smb-time-machine-setup.sh`

# Setup
    # - Edit `mount-tailscale-share.sh` first
    # In Terminal: 
        # mkdir -p ~/.local/bin
        # cp mount-tailscale-share.sh ~/.local/bin/.
        # chmod +x ~/.local/bin/mount-tailscale-share.sh
        # cp com.user.mount-tailscale-share.plist ~/Library/LaunchAgents/.
        # launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.user.mount-tailscale-share.plist
# To disable LaunchAgent: `launchctl bootout gui/$(id -u)/com.user.mount-tailscale-share 2>/dev/null`

set -euo pipefail

readonly TAILSCALE_IP="100.x.x.x"
readonly SHARE_NAME="Share Name"
readonly SMB_PORT=445
readonly SYSTEM_MOUNT_POINT="/Volumes/${SHARE_NAME}"
readonly LOG_FILE="${HOME}/Library/Logs/mount-tailscale-share.log"

readonly MAX_RETRIES=20
readonly RETRY_INTERVAL=3

mkdir -p "$(dirname "$LOG_FILE")"

log() {
    print -r -- "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
}

is_tailscale_connected() {
    if /sbin/route -n get "$TAILSCALE_IP" 2>/dev/null | /usr/bin/grep -q "interface: utun"; then
        return 0
    fi

    if /sbin/ifconfig 2>/dev/null | /usr/bin/awk '/^utun/{iface=$1; getline; if ($0 ~ /inet 100\./) found=1} END{exit !found}'; then
        return 0
    fi

    return 1
}

is_mount_healthy() {
    if ! /sbin/mount | /usr/bin/grep -Fq "on ${SYSTEM_MOUNT_POINT} (smbfs,"; then
        return 1
    fi

    # Verify the mount point responds quickly without hanging
    if /bin/ls -d "$SYSTEM_MOUNT_POINT" >/dev/null 2>&1; then
        return 0
    fi

    return 1
}

if is_mount_healthy; then
    exit 0
fi

# If a stale mount entry exists, attempt a non-blocking unmount before remounting
if /sbin/mount | /usr/bin/grep -Fq "on ${SYSTEM_MOUNT_POINT} (smbfs,"; then
    log "Detected stale SMB mount at '${SYSTEM_MOUNT_POINT}'; attempting unmount."
    /sbin/umount "$SYSTEM_MOUNT_POINT" >/dev/null 2>&1 || true
fi

network_ready=false
for ((i=1; i<=MAX_RETRIES; i++)); do
    if /sbin/route -n get default >/dev/null 2>&1; then
        network_ready=true
        break
    fi
    /bin/sleep "$RETRY_INTERVAL"
done

if [[ "$network_ready" == false ]]; then
    log "Error: Default network route unavailable."
    exit 1
fi

tailscale_ready=false
for ((i=1; i<=MAX_RETRIES; i++)); do
    if is_tailscale_connected; then
        tailscale_ready=true
        break
    fi
    /bin/sleep "$RETRY_INTERVAL"
done

if [[ "$tailscale_ready" == false ]]; then
    log "Error: Tailscale utun interface not active."
    exit 1
fi

smb_ready=false
for ((i=1; i<=MAX_RETRIES; i++)); do
    if /usr/bin/nc -z -G 2 "$TAILSCALE_IP" "$SMB_PORT" >/dev/null 2>&1; then
        smb_ready=true
        break
    fi
    /bin/sleep "$RETRY_INTERVAL"
done

if [[ "$smb_ready" == false ]]; then
    log "Error: SMB port ${SMB_PORT} unreachable on ${TAILSCALE_IP}."
    exit 1
fi

encoded_share_name="${SHARE_NAME// /%20}"
smb_uri="smb://${TAILSCALE_IP}/${encoded_share_name}"

if /usr/bin/osascript -e "mount volume \"${smb_uri}\"" >/dev/null 2>&1; then
    log "Mounted '${SHARE_NAME}' at '${SYSTEM_MOUNT_POINT}'."
    exit 0
else
    log "Error: osascript failed to mount '${smb_uri}'."
    exit 1
fi