<div align="center">

<img src="https://raw.githubusercontent.com/SamXop123/Trackora/main/trackora/assets/trackora_logo.png" alt="Trackora" width="100" />

<br/>

# Trackora
### Premium screen time & app usage tracker for Linux GNOME Wayland *(now also available on Windows)*

*You work hard. Do you know where the time actually goes?*

Trackora is an elegant, privacy-first productivity tool designed primarily for the modern Linux desktop (GNOME Wayland), and expanded to Windows 10/11. It runs silently in the background, logging application usage and window focus, and presents your data in a beautiful, analytical dashboard.

**[Official Website & Interactive Browser Demo](https://trackora-tracker.vercel.app)** • **[Windows Setup](https://trackora-tracker.vercel.app/windows)** • **[Linux Guide](https://trackora-tracker.vercel.app/linux)** • **[FAQ](https://trackora-tracker.vercel.app/faq)**

[![License: Source-Available](https://img.shields.io/badge/License-Source--Available-ef5350.svg?style=flat-square)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Fedora%20%7C%20Mint-informational?style=flat-square&color=5c6bc0)](https://trackora-tracker.vercel.app)
[![GNOME](https://img.shields.io/badge/GNOME-Wayland%20Extension-informational?style=flat-square&color=4db6ac)](https://trackora-tracker.vercel.app/linux)
[![Version](https://img.shields.io/badge/Version-v2.5.0-3b82f6.svg?style=flat-square)](https://github.com/SamXop123/Trackora/releases)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square&color=66bb6a)](docs/DEVELOPMENT.md)
[![Stars](https://img.shields.io/github/stars/SamXop123/Trackora?style=flat-square&color=ffa726)](https://github.com/SamXop123/Trackora/stargazers)


[**Official Site**](https://trackora-tracker.vercel.app) • [**Quick Install**](#installation) • [**Architecture**](#architecture) • [**Features**](#features) • [**Screenshots**](#screenshots) • [**Developer Guide**](docs/DEVELOPMENT.md)

</div>

<br/>

---

<br/>

## Why Trackora?

You open your laptop at 9am with a clear plan.

By noon, you're not sure what happened.

You *feel* like you coded, answered emails, did research. But the day has this strange quality of slipping away — sessions blur together, "quick breaks" expand silently, and the question *"what did I actually do today?"* has no clean answer.

This isn't a discipline problem. It's a **visibility problem.**

Most productivity tools make you do work to track your work. They want timers, check-ins, rituals, and habits you have to build. They assume you'll remember to start and stop things. You won't. Nobody does.

**Trackora takes a different approach.**

Install it. Use your computer exactly as you always have. Trackora watches quietly in the background and builds a precise, beautiful picture of your day — every app, every session, every pattern — without you doing anything at all.

Then, whenever you're curious: *open it, and know.*

<br/> 

---

<br/>

## Installation

---

### 🐧 Linux (Fedora & GNOME Desktop)

#### Option 1: Fedora RPM Package (Recommended)

Download the native Fedora RPM package (`trackora-2.5.0.rpm`) from the latest [Trackora GitHub Releases](https://github.com/SamXop123/Trackora/releases).

Install either by double-clicking the RPM file in GNOME Software, or by running:

```bash
sudo dnf install ./trackora-2.5.0.rpm
```

After installation, launch **Trackora** directly from your GNOME Applications menu.

#### Option 2: Build & Install from Source

```bash
git clone https://github.com/SamXop123/Trackora.git
cd Trackora
chmod +x install.sh
./install.sh
```
<br/>

*Note: If tracking does not immediately capture active window titles, log out of your GNOME session and log back in to reload the extension.*



#### Option 3: Docker (Cross-Platform)

Run Trackora in a container with GUI display forwarding on Linux or Windows (WSL2 / WSLg / X11):

```bash
# Allow X11 display forwarding (Linux)
xhost +local:docker

# Build and start container
docker compose up --build -d
```

#### Uninstallation:
If you wish to remove Trackora, run the uninstaller: `./uninstall.sh`

<br>

---

### 🪟 Windows (10 & 11)

Download **`TrackoraSetup.exe`** from the latest [GitHub Releases](https://github.com/SamXop123/Trackora/releases).

1. Double-click **`TrackoraSetup.exe`** to run the installation wizard.
2. Launch **Trackora** from your Start Menu or Desktop shortcut.
3. Trackora will run silently in the background, minimize to the system tray on close `(X)`, and can optionally auto-start on Windows login.



<br/>

---

<br/>

## Architecture

Trackora consists of three lightweight components working in unison:

```
┌───────────────────────────────┐
│     GNOME Shell Extension     │  ← Hooks into shell events to detect window focus changes
└──────────────┬────────────────┘
               │ (Writes state file)
               ▼
┌───────────────────────────────┐
│  Background Tracking Service  │  ← Lightweight daemon monitoring focus changes
└──────────────┬────────────────┘
               │ (Persists sessions)
               ▼
┌───────────────────────────────┐
│        SQLite Database        │  ← Local database (~/.local/share/trackora/)
└──────────────┬────────────────┘
               │ (Queries statistics)
               ▼
┌───────────────────────────────┐
│          PySide6 GUI          │  ← Interactive dashboard launched on demand
└───────────────────────────────┘
```

1. **GNOME Shell Extension**: Monitors active window properties and logs them to a transient JSON state file.
2. **Background Tracking Service**: A systemd user service that polls the state file, filters idle time, and groups sessions.
3. **PySide6 GUI**: A modern desktop client built with custom dark-themed widgets to view metrics, trends, and history.

<br/>

---

<br/>

## Features

### 📊 Dashboard
Your day at a glance. Shows today's accumulated screen time, weekly usage trends, active timeline, and top applications. 

### 🕒 Timeline
Scroll back through your day chronologically. View exactly when you opened which app, how long you stayed, and when you switched. Focus sessions can be consolidated to group fragmented app usage.

### 🗓️ Calendar
A dedicated monthly view that visualizes your screen time patterns day by day across the entire month. Click any day on the calendar to reveal a deep dive into that day's activity.

### 📱 Application Analytics
A ranked ledger of all applications used, sorted by total duration. Includes metrics like session counts, average session length, and frequency.

### 💡 Insights
Understands your workspace habits. Surfaced insights include peak usage hours, focus metrics, context switching rate, and application categories.

### 📈 Reports
Review historical data across days, weeks, or custom date ranges. Zoom out to see long-term habits or export raw tables.

### ⚙️ Settings & Diagnostics
Full visibility into the health of the background daemon, database connection, and file locations. Allows quick database backups or complete data purging.

<br/>

---

<br/>

## Screenshots

| Dashboard | Timeline |
|:---:|:---:|
| ![Dashboard Overview](trackora/assets/screenshots/dashboard-week.png) | ![Timeline Breakdown](trackora/assets/screenshots/Timeline.png) |
| *Live activity overview* | *Session breakdown timeline* |

| Insights | Reports |
|:---:|:---:|
| ![Insights Analytics](trackora/assets/screenshots/insights.png) | ![Reports Summary](trackora/assets/screenshots/Reports-monthly.png) |
| *Productivity & habit patterns* | *Custom date range logs* |

| Application | Settings |
|:---:|:---:|
| ![Applications Usage](trackora/assets/screenshots/applications.png) | ![Settings Page](trackora/assets/screenshots/settings.png) |
| *Applications usage breakdown* | *Trackora Settings & Info* |

<br/>

---

<br/>

## Privacy

Trackora is **local-first by design.** Your activity data belongs to you — it never leaves your machine.

Trackora does **not**:

- ☁️ Upload your data anywhere
- 🔐 Require an account or login
- 💳 Require a subscription
- 📡 Send telemetry or analytics to external servers

Everything is stored in a local SQLite database on your own filesystem. You can inspect it, export it, back it up, or delete it at any time from within the app.


---


### Highlights in v2.5.0 & Upcoming
- **Recent Shipped Highlights ([Full Changelog](docs/CHANGELOG.md))**: Dark-Only Theme System (6 palettes with live switching), Distraction Timers & Alerts, GNOME Shell extension & AppStream store ID migration, App Deep-Dive modal, Today/Yesterday Timeline toggle, Monthly Calendar view, Linux Mint `.deb` X11 backend, 7-day rolling SQLite auto-backups, and JSON export/import.
- **Upcoming**: Productivity scoring, category daily targets, and extended CSV/PDF report exports.


---


## Contributing

Trackora is actively developed and welcomes contributions of all kinds.

- 🐛 **Found a bug?** [Open an issue](https://github.com/SamXop123/Trackora/issues)
- 💡 **Have an idea?** [Start a discussion](https://github.com/SamXop123/Trackora/discussions)
- 🔧 **Want to build?** Read [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for architecture, setup, and contributor docs, then fork the repo and open a pull request (source-available under [LICENSE](LICENSE); forks are welcome for contributions, while rebranding or publishing modified standalone distributions is prohibited).

If Trackora helped you understand your time a little better, **a star ⭐ means a lot.** It helps more Windows and Linux users discover Trackora Desktop!

---

<br/>

<div align="center">

Built for Windows & Linux users who want to understand their time.


*Stop guessing. Start knowing.*

</div>
