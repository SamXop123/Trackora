#!/usr/bin/env bash
#
# Trackora Source Installer for Linux Mint / Ubuntu / Debian (X11 & Wayland)
# Creates an isolated PEP-668-safe virtual environment under ~/.local/share/trackora/venv.
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

DATA_DIR="${XDG_DATA_HOME:-${HOME}/.local/share}/trackora"
VENV_DIR="${DATA_DIR}/venv"
BIN_DIR="${HOME}/.local/bin"
APP_DIR="${HOME}/.local/share/applications"
ICON_DIR="${HOME}/.local/share/icons/hicolor/256x256/apps"
SERVICE_DIR="${HOME}/.config/systemd/user"
AUTOSTART_DIR="${HOME}/.config/autostart"

echo "=== Trackora Installer (Linux Mint / Ubuntu / Debian) ==="

if ! command -v python3 >/dev/null 2>&1; then
    echo "Error: python3 is required. Install with: sudo apt install python3 python3-venv" >&2
    exit 1
fi

echo "[1/5] Creating isolated Python virtual environment in ${VENV_DIR}..."
mkdir -p "${DATA_DIR}" "${BIN_DIR}" "${APP_DIR}" "${ICON_DIR}" "${SERVICE_DIR}" "${AUTOSTART_DIR}"
python3 -m venv "${VENV_DIR}"

echo "[2/5] Installing Trackora and GUI dependencies..."
"${VENV_DIR}/bin/python" -m pip install --upgrade pip
"${VENV_DIR}/bin/pip" install "${SRC_DIR}"

echo "[3/5] Creating CLI & GUI launchers in ${BIN_DIR}..."
cat > "${BIN_DIR}/trackora-gui" << EOF
#!/bin/sh
exec "${VENV_DIR}/bin/trackora-gui" "\$@"
EOF
chmod +x "${BIN_DIR}/trackora-gui"

cat > "${BIN_DIR}/trackora-daemon" << EOF
#!/bin/sh
exec "${VENV_DIR}/bin/trackora-daemon" "\$@"
EOF
chmod +x "${BIN_DIR}/trackora-daemon"

echo "[4/5] Installing desktop entry, icon, systemd service, and X11 autostart..."
sed "s|^Exec=.*|Exec=${BIN_DIR}/trackora-gui|" \
    "${SRC_DIR}/trackora/assets/trackora.desktop" > "${APP_DIR}/trackora.desktop"
cp "${SRC_DIR}/trackora/assets/trackora_logo.png" "${ICON_DIR}/trackora.png"

sed "s|^ExecStart=.*|ExecStart=${BIN_DIR}/trackora-daemon|" \
    "${SCRIPT_DIR}/systemd/trackora.service" > "${SERVICE_DIR}/trackora.service"

sed "s|/usr/bin/trackora-daemon|${BIN_DIR}/trackora-daemon|g" \
    "${SCRIPT_DIR}/autostart/trackora-daemon.desktop" > "${AUTOSTART_DIR}/trackora-daemon.desktop"

echo "[5/5] Enabling and starting background tracking service..."
if command -v systemctl >/dev/null 2>&1; then
    systemctl --user daemon-reload || true
    systemctl --user enable trackora.service || true
    systemctl --user restart trackora.service || true
fi

if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database -q "${APP_DIR}" || true
fi

echo ""
echo "Trackora installed successfully!"
echo "Make sure ${BIN_DIR} is in your PATH, or launch Trackora from your Mint application menu."
