#!/usr/bin/env bash
#
# Trackora Uninstaller for Linux Mint / Ubuntu / Debian source installs.
#

set -euo pipefail

DATA_DIR="${XDG_DATA_HOME:-${HOME}/.local/share}/trackora"
VENV_DIR="${DATA_DIR}/venv"
BIN_DIR="${HOME}/.local/bin"
APP_DIR="${HOME}/.local/share/applications"
ICON_PATH="${HOME}/.local/share/icons/hicolor/256x256/apps/trackora.png"
SERVICE_FILE="${HOME}/.config/systemd/user/trackora.service"
AUTOSTART_FILE="${HOME}/.config/autostart/trackora-daemon.desktop"

if command -v systemctl >/dev/null 2>&1; then
    systemctl --user stop trackora.service 2>/dev/null || true
    systemctl --user disable trackora.service 2>/dev/null || true
fi

rm -rf "${VENV_DIR}"
rm -f "${BIN_DIR}/trackora-gui" "${BIN_DIR}/trackora-daemon"
rm -f "${APP_DIR}/trackora.desktop" "${ICON_PATH}" "${SERVICE_FILE}" "${AUTOSTART_FILE}"

if command -v systemctl >/dev/null 2>&1; then
    systemctl --user daemon-reload 2>/dev/null || true
fi

echo "Trackora binaries and services removed. Your database in ${DATA_DIR} was preserved."
