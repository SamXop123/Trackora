#!/usr/bin/env bash
#
# Build a standalone .deb package for Linux Mint / Ubuntu / Debian.
# Produces dist/trackora_<version>_<arch>.deb with zero Python/PySide6 apt dependencies.
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${ROOT_DIR}"

if [ ! -f "pyproject.toml" ]; then
    echo "Error: pyproject.toml not found in ${ROOT_DIR}" >&2
    exit 1
fi

VERSION=$(python3 -c "
import re
content = open('pyproject.toml', encoding='utf-8').read()
m = re.search(r'^version\s*=\s*\"([^\"]+)\"', content, re.MULTILINE)
if not m:
    raise SystemExit('Could not parse version from pyproject.toml')
print(m.group(1))
")

# Debian policy expects ~ before pre-release identifiers (e.g. 2.4.0rc1 -> 2.4.0~rc1)
DEB_VERSION=$(echo "${VERSION}" | sed -E 's/(rc|a|b)([0-9]+)/~\1\2/')
ARCH=$(dpkg --print-architecture)
PKG_NAME="trackora_${DEB_VERSION}_${ARCH}"
BUILD_WORK="build-deb"
STAGE_DIR="${BUILD_WORK}/${PKG_NAME}"

echo "Building ${PKG_NAME}.deb (app version ${VERSION})..."

rm -rf "${BUILD_WORK}" "dist/${PKG_NAME}.deb"
mkdir -p "${STAGE_DIR}/DEBIAN" \
         "${STAGE_DIR}/opt/trackora" \
         "${STAGE_DIR}/usr/bin" \
         "${STAGE_DIR}/usr/share/applications" \
         "${STAGE_DIR}/usr/share/pixmaps" \
         "${STAGE_DIR}/usr/lib/systemd/user" \
         "${STAGE_DIR}/etc/xdg/autostart" \
         dist

EXCLUDES=(
    --exclude-module=torch
    --exclude-module=tensorflow
    --exclude-module=pandas
    --exclude-module=scipy
    --exclude-module=matplotlib
    --exclude-module=pygame
    --exclude-module=onnxruntime
    --exclude-module=keras
    --exclude-module=scikit-learn
    --exclude-module=sympy
    --exclude-module=lxml
    --exclude-module=numba
    --exclude-module=llvmlite
    --exclude-module=networkx
    --exclude-module=scikit-image
    --exclude-module=PIL
    --exclude-module=jinja2
)

echo "[1/4] Building trackora-dashboard binary via PyInstaller..."
python3 -m PyInstaller \
    --noconfirm \
    --windowed \
    --workpath "${BUILD_WORK}/pyi-gui" \
    --specpath "${BUILD_WORK}" \
    --distpath "${BUILD_WORK}/pyi-dist" \
    --name="trackora-dashboard" \
    --add-data="${ROOT_DIR}/trackora/assets:trackora/assets" \
    --collect-submodules="trackora" \
    --hidden-import="trackora.x11" \
    --hidden-import="trackora.x11.session" \
    --hidden-import="trackora.x11.tracker" \
    "${EXCLUDES[@]}" \
    "${ROOT_DIR}/trackora/gui/__main__.py"

echo "[2/4] Building trackora daemon binary via PyInstaller..."
python3 -m PyInstaller \
    --noconfirm \
    --console \
    --workpath "${BUILD_WORK}/pyi-daemon" \
    --specpath "${BUILD_WORK}" \
    --distpath "${BUILD_WORK}/pyi-dist" \
    --name="trackora" \
    --collect-submodules="trackora" \
    --hidden-import="trackora.x11" \
    --hidden-import="trackora.x11.session" \
    --hidden-import="trackora.x11.tracker" \
    "${EXCLUDES[@]}" \
    "${ROOT_DIR}/trackora/__main__.py"

echo "[3/4] Staging /opt/trackora and desktop integration files..."
cp -a "${BUILD_WORK}/pyi-dist/trackora-dashboard/." "${STAGE_DIR}/opt/trackora/"
cp -a "${BUILD_WORK}/pyi-dist/trackora/trackora" "${STAGE_DIR}/opt/trackora/trackora"
# Merge daemon _internal libraries if any unique files exist
if [ -d "${BUILD_WORK}/pyi-dist/trackora/_internal" ]; then
    cp -an "${BUILD_WORK}/pyi-dist/trackora/_internal/." "${STAGE_DIR}/opt/trackora/_internal/"
fi
chmod 0755 "${STAGE_DIR}/opt/trackora/trackora-dashboard" "${STAGE_DIR}/opt/trackora/trackora"

cat > "${STAGE_DIR}/usr/bin/trackora-gui" << 'EOF'
#!/bin/sh
exec /opt/trackora/trackora-dashboard "$@"
EOF
chmod 0755 "${STAGE_DIR}/usr/bin/trackora-gui"

cat > "${STAGE_DIR}/usr/bin/trackora-daemon" << 'EOF'
#!/bin/sh
exec /opt/trackora/trackora "$@"
EOF
chmod 0755 "${STAGE_DIR}/usr/bin/trackora-daemon"

install -m 0644 trackora/assets/trackora.desktop "${STAGE_DIR}/usr/share/applications/trackora.desktop"
install -m 0644 trackora/assets/trackora_logo.png "${STAGE_DIR}/usr/share/pixmaps/trackora.png"
install -m 0644 mint/systemd/trackora.service "${STAGE_DIR}/usr/lib/systemd/user/trackora.service"
install -m 0644 mint/autostart/trackora-daemon.desktop "${STAGE_DIR}/etc/xdg/autostart/trackora-daemon.desktop"

INSTALLED_SIZE=$(du -ks "${STAGE_DIR}/opt" "${STAGE_DIR}/usr" "${STAGE_DIR}/etc" | awk '{s+=$1} END {print s}')

cat > "${STAGE_DIR}/DEBIAN/control" << EOF
Package: trackora
Version: ${DEB_VERSION}
Section: utils
Priority: optional
Architecture: ${ARCH}
Installed-Size: ${INSTALLED_SIZE}
Maintainer: SamXop123 <https://github.com/SamXop123/Trackora>
Homepage: https://github.com/SamXop123/Trackora
Depends: libc6, libglib2.0-0t64 | libglib2.0-0, libegl1, libgl1, libdbus-1-3, libfontconfig1, libx11-6, libxext6, libxrender1, libxkbcommon-x11-0, libxcb-cursor0, libxcb-icccm4, libxcb-image0, libxcb-keysyms1, libxcb-render-util0, libxcb-shape0, libxcb-randr0, libxcb-xfixes0, libxi6, libx11-xcb1
Recommends: x11-utils, libxss1
Description: Privacy-focused activity and screen time tracker
 Trackora tracks active application usage locally in SQLite and provides an
 interactive PySide6 desktop dashboard. Built for Linux Mint (X11/Cinnamon/MATE/XFCE),
 Ubuntu/Debian, and Fedora GNOME Wayland.
EOF

cat > "${STAGE_DIR}/DEBIAN/postinst" << 'EOF'
#!/bin/sh
set -e
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database -q /usr/share/applications || true
fi
if command -v systemctl >/dev/null 2>&1; then
    systemctl --global enable trackora.service >/dev/null 2>&1 || true
fi
exit 0
EOF
chmod 0755 "${STAGE_DIR}/DEBIAN/postinst"

cat > "${STAGE_DIR}/DEBIAN/prerm" << 'EOF'
#!/bin/sh
set -e
if [ "$1" = "remove" ] && command -v systemctl >/dev/null 2>&1; then
    systemctl --global disable trackora.service >/dev/null 2>&1 || true
fi
exit 0
EOF
chmod 0755 "${STAGE_DIR}/DEBIAN/prerm"

echo "[4/4] Packaging .deb with dpkg-deb..."
dpkg-deb --root-owner-group --build "${STAGE_DIR}" "dist/${PKG_NAME}.deb"
rm -rf "${BUILD_WORK}"

echo "Built package: dist/${PKG_NAME}.deb"
ls -lh "dist/${PKG_NAME}.deb"
