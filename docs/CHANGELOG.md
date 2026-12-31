# Changelog

All notable changes to the Trackora project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.5.0] - 2026-12-29

This release introduces a curated **Dark-Only Theme System** with live switching across every page and chart, **Distraction Timers & Alerts** for daily per-app usage limits, **Linux Mint / X11 & `.deb` desktop support**, and updated **GNOME Shell extension / AppStream IDs** for store distribution.

### Dark-Only Theme System
- **6 Curated Dark Palettes**: Switch between **Midnight Observatory**, **Emerald Noir**, **Cyber Amethyst**, **Crimson Carbon**, **Solar Obsidian**, and **Arctic Cyan** in **Settings → General**.
- **Instant Live Switching**: Applying a theme updates all pages, custom-painted charts, timelines, calendars, deep-dive modals, and the system tray menu immediately, persisting across restarts.

### Distraction Timers & Alerts
- **Per-App Daily Limits**: Add distracting applications (or custom app/window tokens) with daily minute limits (`15m`, `30m`, `1h`, `2h`, or custom `1–720m`) in **Settings → Tracking**.
- **Real-Time Desktop Alerts**: Automatically triggers a desktop tray notification and in-app toast alert once daily usage for a configured distracting app reaches its limit.

### Linux Mint & X11 Support
- **Native X11 Window & Idle Tracking**: Automatic X11 session detection and daemon routing for Linux Mint (Cinnamon, XFCE, MATE) without requiring the GNOME Shell extension.
- **Diagnostics, App Names & Packaging**: Live X11 tracking diagnostics in **Settings**, friendly display names for default Linux Mint apps, systemd/XDG autostart support, and standalone `.deb` packaging (`build-deb.sh` + CI release workflow).

### Store & Extension ID Readiness
- **UUID & AppStream Migration**: Updated the GNOME Shell extension UUID from `trackora@trackora.dev` to `trackora@samxop123.github.io` and the AppStream ID to `io.github.samxop123.Trackora` across `install.sh`, `uninstall.sh`, `trackora-rpm.spec`, `trackora.metainfo.xml`, and `shell-extension/`.

## [2.4.0] - 2026-12-02

This release introduces the **App Deep-Dive Modal** for inspecting per-app window titles, 7-day trends, and peak usage hours, adds **Today / Yesterday** filtering to the Timeline, wires up full **Database Backup & JSON Export/Import**, and connects all remaining Settings controls across Linux and Windows.

### App Deep-Dive Modal
- **Single-App Analytics Profile**: Click any application on the **Applications** page or **Top Applications** on the **Dashboard** to open an interactive Deep-Dive Modal (`Today`, `7 Days`, `30 Days`).
- **Window-Title Breakdown**: Surfaces exact window titles, projects, and tabs inside each app, ranked by duration, session count, and percentage share.
- **7-Day Trend & Peak Hours Charts**: Interactive bar charts with hover tooltips showing daily usage momentum and 24-hour peak activity.
- **Quick Category Override & Exclusion**: Re-assign any app's category (`Development`, `Browsers`, `Communication`, `Music`, `Utilities`, `System`, `Other`, or `Auto`) or exclude/restore it from tracking in one click with instant cross-page refresh.

### Timeline & Data Management
- **Day-Filtered Timeline View**: Added a **Today / Yesterday** segmented selector to the **Timeline** header with synchronized day summaries and captions.
- **Database Backup, Export & Import**: Wired up **Backup Database** (safe online SQLite backup), **Export JSON**, and **Import JSON** (`trackora-sessions` format with duplicate and malformed-row protection) in **Settings → Data**.

### Settings & Cross-Platform Fixes (Linux & Windows)
- **Minimize to Tray & Notifications**: Closing the window now exits cleanly when **Minimize to Tray** is disabled, and tray notifications respect the **Notifications** preference.
- **Daily Auto-Backup**: Implemented scheduled 24-hour rolling SQLite backups (`trackora_daily_backup_YYYY-MM-DD.db`, retaining the last 7 days) using atomic file replacement safe on both Windows and Linux.
- **Live Polling Interval**: The background tracking daemon now applies **Polling Interval** changes (`1s` / `3s` / `5s` / `10s`) live without restarting and scales idle/stale thresholds accordingly.
- **Real-Time Exclusion & Cache Sync**: Adding or removing excluded apps immediately takes effect in the running tracker and clears Dashboard and Calendar caches.
- **Linux Source Installation Fix**: Updated `systemd/trackora.service` to invoke `/usr/bin/python3 -m trackora` so `./install.sh` source installs start cleanly without requiring `/usr/bin/trackora-daemon`.
- **Settings Cleanup**: Removed unused *Debug Logging* and *Developer Info* placeholder switches from **Settings → Advanced**.

### Website & Release Automation
- **Landing Page Light Theme**: Added light theme support with persistent preference, toggle controls, and `Ctrl+K` Command Palette switching (`T`).
- **Automated CI Releases**: Added `.github/workflows/release.yml` to build the Windows installer (`TrackoraSetup.exe`), Fedora RPM, and `.tar.gz` release archive automatically on version tags.

---

## [2.3.0] - 2026-10-23

This release introduces the **Calendar View** — a dedicated monthly view that visualizes your screen time patterns day by day across the entire month. We’ve also streamlined the sidebar navigation to keep your workspace focused on the analytics that matter most.

### All-New Monthly Calendar
- **Month-at-a-Glance Intelligence**: Answers the question *"How did I spend my time across the month?"* with a clean, high-density 7-column monthly view (Monday → Sunday).
- **Subtle Usage Intensity Tiers**: Days indicate your screen time intensity at a glance using Trackora's calm dark visual language (low, normal, and deep focus activity) without noisy or aggressive heatmaps.
- **Interactive Day Details**: Click any day on the calendar to reveal a deep dive into that day's activity:
  - Total tracked screen time and count of active apps.
  - Top application used during that day.
  - Category breakdown (Browsers, Development, Utilities, Communication, etc.) showing focus distribution.
  - Major usage ranking with proportional time bars.
- **Smooth Month Navigation**: Browse historical activity with quick previous/next month controls, or jump straight back to current activity with the **Today** shortcut.
- **Instant Day Previews**: Fluid, responsive day cell interactions with subtle hover feedback and clear today indicators.

### Navigation & UX Polish
- **Streamlined Sidebar**: Removed the legacy Goals section to give more room and focus to core analytics (Dashboard, Timeline, Calendar, Applications, Insights, and Reports).

## [2.2.1] - 2026-09-04

### Fixed (Linux)
- **App Name & Icon Resolution**: Fixed icon prioritization and reverse-DNS Flatpak identifiers (VS Code, Obsidian, GNOME Papers) to display clean names and correct icons.
- **Dynamic Desktop Indexer**: Added `.desktop` file scanning to automatically extract `Name=` and `Icon=` metadata for unmapped applications.

### Fixed (Windows)
- **UWP App Detection (`ApplicationFrameHost`)**: Resolved `ApplicationFrameHost` container process to correctly identify and log underlying UWP apps (OneNote, Settings, Calculator, Photos).
- **Store & WhatsApp App Icons**: Enhanced UWP asset scanner to reliably extract high-resolution icons for WhatsApp and Windows Store apps.

---

## [2.2.0] - 2026-08-15

This release introduces the ability to **pause tracking** and **exclude specific applications from being tracked**, followed by a major performance engine overhaul ($O(N)$ analytics math & async icon extraction), data protection backups, native Windows High-DPI scaling, and refined UI/UX improvements.

### Pause Tracking & Excluded Applications
- **Global Pause Tracking State**:
  - Added global tracking pause control accessible from both the System Tray context menu and the Dashboard UI.
  - Automatically finalizes active session recording and displays a dedicated `PAUSED` pill badge (`#f59e0b`) while clearing active application timers.
  - Ensures full bi-directional state synchronization between the background daemon service, system tray, and GUI client.
- **Excluded Applications Management**:
  - Introduced an interactive Excluded Applications selector in Settings (`get_all_detected_applications()`) allowing users to pick installed desktop apps or running processes to ignore.
  - Excluded applications are filtered out by the tracking engine before database persistence to maintain strict user privacy.

### Performance & Engine Overhaul
- **$O(N)$ Floating-Point Analytics Engine**:
  - Replaced nested ISO date string parsing with single-pass floating-point epoch math, speeding up 30-day and 90-day Reports queries from 5 seconds to **~3 ms** (over 900x faster).
  - Added SQLite database indexes on session timestamps and app names to eliminate full-table scans.
  - Added smart in-memory query caching with database modification checks for instantaneous range filter switching.
- **Asynchronous Icon Extraction (`QThreadPool`)**:
  - Moved Windows shell `.exe` icon extraction to background worker threads so Application cards render in **0 ms** with no UI thread freeze.
  - Indexed Windows Start Menu shortcuts in memory to eliminate repeated directory scans.
- **Instantaneous Tab Navigation**:
  - Made sidebar tab switches and navigation instantaneous with deferred data reloads.

### Data Protection & Installer Safety
- **Safe Installer & Database Isolation**:
  - Updated Inno Setup installer scripts to strictly preserve user tracking database `%LOCALAPPDATA%\trackora\trackora.db` across re-installations and uninstalls.
  - Added automatic process termination hooks (`taskkill`) during setup and teardown to prevent locked executable files.
- **Automated Online Rolling Backup**:
  - Implemented SQLite online backup engine (`trackora/database/sqlite.py`) creating non-blocking automatic backups at `%LOCALAPPDATA%\trackora\backups\trackora_auto_backup.db`.

### Dashboard & UI Polish
- **Top Applications Progress Bars**:
  - Built a dedicated custom-painted `_ProgressBar` component with a vibrant electric blue gradient (`#3b82f6` $\rightarrow$ `#60a5fa`), text baseline alignment, and relative scaling.
- **Hourly Bar Chart Tooltip Headroom**:
  - Expanded top chart padding to `28px` with boundary clamping to prevent tooltip text truncation on peak 58m–60m bars.

### Settings & Management Fixes
- **Wipe Database & Reset Today**:
  - Fixed SQLite transaction handling for autocommit `DELETE` and `VACUUM` commands.
  - Added `data_reset_requested` signal in `MainWindow` to instantly reload in-memory caches across all dashboard pages after a reset.

### Display & Windows High-DPI Polish
- **Per-Monitor v2 High-DPI Awareness**:
  - Configured native Windows Per-Monitor High-DPI awareness (`DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2`) and pass-through scaling policy.
  - Enabled sub-pixel font anti-aliasing and full hinting, eliminating blurry or pixelated text on high-resolution displays.

---

## [2.1.0] - 2026-08-02

This minor release brings Timeline pagination, high-performance icon caching, system tray fixes for Windows, desktop tracking enhancements across Linux & Windows, and general Quality of Life (QoL) improvements.

### Added & Improved
- **Timeline Pagination & UX Polish**:
  - Pagination controls for Timeline entries with optimized database queries.
  - Smooth timeline scrolling fixes and responsive layouts.
- **Icon Caching Engine**:
  - Dynamic application icon caching to reduce I/O overhead and instantly load application icons across dashboard pages.
- **Windows System Tray & Focus Fixes**:
  - Enhanced tray menu interactions and active window focus handling.
- **Desktop Tracking & Platform QoLs**:
  - Refined desktop tracking accuracy for Linux (GNOME Wayland) and Windows 10/11.

---

## [2.0.0] - 2026-07-28

This major release introduces full native support for Microsoft Windows (10/11), bringing Trackora's premium screen time and productivity tracking to Windows alongside Linux GNOME Wayland.

### Added (Windows Native Support)
- **Native Win32 Tracking Engine (`windows/tracker.py`)**:
  - Direct Win32 API window focus tracking using `GetForegroundWindow`, `GetWindowThreadProcessId`, and process executable path resolution.
  - Smart Windows Lock Screen & Sleep filtering (ignores `LockApp.exe` so lock screen / sleep mode is recorded as idle time).
- **Windows System Tray Integration (`trackora/gui/dashboard_window.py`)**:
  - System tray icon with custom dark-themed context menu ("Open Dashboard", "Quit Trackora") and hover tooltip.
  - Window close `(X)` minimizes silently to the system tray so background tracking continues uninterrupted.
  - Native `SetForegroundWindow` taskbar focus retention keeping the Windows tray overflow panel open while interacting with options.
- **Single-Instance Protection (`trackora-gui.lock`)**:
  - Advisory lock file preventing multiple GUI windows from opening simultaneously; automatically restores existing dashboard window if launched twice.
- **Auto-Track on Startup Toggle**:
  - Windows Registry autostart management (`HKCU\Software\Microsoft\Windows\CurrentVersion\Run`) with customizable toggle in the Settings tab.
- **High-Resolution App Icon Extraction (`trackora/gui/utils.py`)**:
  - Fuzzy case-insensitive process path resolution and recursive UWP PNG asset extractor for Windows Store apps (WhatsApp, Photos, etc.).
- **Standalone Windows Installer Packaging**:
  - Automated compilation pipeline (`build-windows.ps1` and `build-installer.iss`) building a standalone, zero-dependency `TrackoraSetup.exe`.

---

## [1.0.1] - 2026-07-08

### Fixed
- Fixed a critical bug causing a GNOME login loop on Fedora Wayland. Corrected systemd user service dependencies by removing `Wants=graphical-session.target` and updating the install target to `WantedBy=graphical-session.target`.

---

## [1.0.0] - 2026-07-07

This release marks the first stable public launch of the Trackora suite, including the core background services, compositor extensions, and desktop visualization dashboard.

---

## [1.0.0-rc1] - 2026-06-29

Trackora is now ready for the v1.0.0 Release Candidate 1 (RC1) release. This release focuses on final release polish, robust Fedora RPM packaging, and standard installation pipelines.

### Packaging
- Native Fedora RPM package (`trackora-1.0.0-rc1.rpm`) for simple system-wide installation.
- Clean desktop launcher (`trackora.desktop`) registered in `/usr/share/applications/`.
- Full GNOME application menu integration with high-quality icons and system categorization.
- Standardized AppStream metadata (`trackora.metainfo.xml`) supporting software centers.
- Modern Python packaging with `pyproject.toml` and CLI entry points (`trackora-gui`, `trackora-daemon`).
- Improved system-wide asset management and resolution helpers.

### Installation
- Simplified installation via native Fedora software managers.
- Legacy installation script (`install.sh`) retained for manual or custom environment setups.
- RPM installation recommended as the primary distribution method.

### Improvements
- Packaging and dependencies fixes: PySide6 and PyQtGraph dependencies mapped to native Fedora packages.
- Desktop integration fixes: Wayland window class and name matched with `StartupWMClass` to display correctly in GNOME dock.
- Runtime dependency fixes: automated PySide6 extension activation and daemon service initialization.
- Resource path improvements: flexible asset resolution from system, local git repository, or wheel bundle.
- General stability and error handling improvements.

---

### Added
- **Core Tracking Engine**:
  - Headless tracking service daemon (`python3 -m trackora`) using a robust state machine to track window switches, heartbeats, and idle ticks.
  - Multi-instance prevention utilizing standard advisory kernel file locking (`fcntl.flock`).
  - Stale session recovery automatically repairing unclosed records on system startup.
- **GNOME Shell Extension**:
  - Compositor window manager integration querying active application class names and window titles securely on Wayland.
  - Asynchronous, atomic JSON state writes to avoid IPC read collisions.
- **SQLite Database Store**:
  - Standardized local database schema storing structured user sessions.
  - Filtered partial unique index ensuring a single active session in the database.
- **systemd Integration**:
  - Dedicated systemd user service configurations ensuring background tracking starts automatically on user login.
- **Desktop Dashboard (PySide6)**:
  - **Dashboard Page**: Today's time stats, top applications, and weekly activity bar graphs.
  - **Timeline Page**: Chronological list of user activity.
  - **Applications Page**: Ranked list of app focus durations, session totals, and percentages.
  - **Insights Page**: Switch tracking, context switches per hour, and focus analytics.
  - **Reports Page**: Custom calendar selector with SVG icons and historical range summaries.
  - **Settings & Diagnostics Page**: Real-time service status, database controls, data export tools, and path indicators.
- **Premium UI Components**:
  - Animated `_FilterBtn` and `_ActionCard` using linear color interpolation for state transitions.
  - Custom custom-painted `_Switch` button toggles replacing standard Qt checkboxes.
  - Graphics effects with transient page-fade animations inside the main stacked layout.

---

## [0.1.0] - Initial Development Sandbox

- Prototype implementation of SQLite database tracking.
- Draft GNOME Shell extension tracking `Meta.Window` focus.
- Draft PyQt interface displaying raw session logs.
