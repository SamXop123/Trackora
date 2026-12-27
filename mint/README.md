# Trackora for Linux Mint (Ubuntu / Debian)

This folder contains the packaging and installation setup for **Linux Mint** (Cinnamon, MATE, XFCE) and other X11-based Ubuntu/Debian distributions.

## How It Works
Linux Mint does not use GNOME Shell, so Trackora automatically switches to its native X11 backend ([`trackora/x11`](../trackora/x11)) whenever an X11 session (`$DISPLAY` + X11) is detected:

- Queries `_NET_ACTIVE_WINDOW`, `WM_CLASS`, and `_NET_WM_NAME` / `WM_NAME` directly via `libX11.so.6` (`ctypes` with safe `BadWindow` error handling and `xprop` CLI fallback).
- Detects keyboard/mouse AFK idle time via `libXss.so.1` (`XScreenSaverQueryInfo`) or `xprintidle` (5-minute default threshold, matching Windows).
- Detects lock screens (`cinnamon-screensaver`, `mate-screensaver`, `xfce4-screensaver`, `light-locker`, etc.) and X11 desktop shells (`nemo-desktop`, `xfdesktop`, `caja-desktop`).
- Ships standalone PySide6 binaries inside `/opt/trackora` in the `.deb` package so Mint 21/22 users don't run into Ubuntu's missing `python3-pyside6` apt package or PEP 668 `pip` restrictions.

## Installing from `.deb` (Recommended)
Download `trackora_<version>_amd64.deb` from GitHub Releases and double-click it (GDebi) or run:

```bash
sudo apt install ./trackora_*.deb
```

## Installing from Source
```bash
chmod +x mint/install.sh
./mint/install.sh
```
