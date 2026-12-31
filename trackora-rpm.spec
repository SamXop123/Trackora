# Disable version-locked Python bytecode compilation so this noarch RPM works
# across all Fedora releases regardless of Python 3.x minor version.
%global __brp_python_bytecompile %{nil}

Name:           trackora
Version:        2.5.0
Release:        1%{?dist}
Summary:        Privacy-focused activity and screen time tracker for GNOME Wayland

License:        LicenseRef-proprietary
URL:            https://github.com/SamXop123/Trackora
Source0:        %{name}-%{version}.tar.gz

BuildArch:      noarch
AutoReq:        no

BuildRequires:  python3
BuildRequires:  desktop-file-utils
BuildRequires:  libappstream-glib

Requires:       python3 >= 3.8
Requires:       python3-pyside6 >= 6
Requires:       python3-pyqtgraph >= 0.12
Requires:       gnome-shell >= 45
Requires(post): systemd
Requires(preun): systemd
Requires(postun): systemd

%description
Trackora is a local-first, privacy-focused activity and screen time tracker
designed for GNOME Shell on Fedora Wayland.

It runs silently in the background via a lightweight GNOME Shell extension
and systemd user service, recording active applications and focused window
titles in a local SQLite database with zero cloud uploads or telemetry.

Key features:
- Automatic active window & application usage tracking with idle detection
- Interactive Dashboard, App Deep-Dive Modal, Timeline, and Monthly Calendar
- Insights, Reports, smart app categorization, and custom exclusions
- Built-in database backups, rolling auto-backups, and JSON export/import

%prep
%autosetup -n %{name}-%{version}

%build
# Pure Python package; installed directly into %%{_datadir}/trackora

%install
# Install Python package into a Python-version-independent system directory
mkdir -p %{buildroot}%{_datadir}/trackora/trackora
cp -rp trackora/* %{buildroot}%{_datadir}/trackora/trackora/
find %{buildroot}%{_datadir}/trackora -type d -name "__pycache__" -exec rm -rf {} +
find %{buildroot}%{_datadir}/trackora -type f -name "*.py[co]" -delete

# Install CLI / GUI entrypoints
mkdir -p %{buildroot}%{_bindir}
cat << 'EOF' > %{buildroot}%{_bindir}/trackora-gui
#!/usr/bin/python3 -sP
import sys

APP_DIR = "%{_datadir}/trackora"
if APP_DIR not in sys.path:
    sys.path.insert(0, APP_DIR)

from trackora.gui.app import main

if __name__ == "__main__":
    sys.exit(main())
EOF
chmod 0755 %{buildroot}%{_bindir}/trackora-gui

cat << 'EOF' > %{buildroot}%{_bindir}/trackora-daemon
#!/usr/bin/python3 -sP
import sys

APP_DIR = "%{_datadir}/trackora"
if APP_DIR not in sys.path:
    sys.path.insert(0, APP_DIR)

from trackora.cli import main

if __name__ == "__main__":
    sys.exit(main())
EOF
chmod 0755 %{buildroot}%{_bindir}/trackora-daemon

# Install systemd user service with PYTHONPATH pointing to %%{_datadir}/trackora
install -m 0644 -D systemd/trackora.service %{buildroot}%{_userunitdir}/trackora.service
sed -i 's|^Environment=PYTHONUNBUFFERED=1|Environment=PYTHONUNBUFFERED=1\nEnvironment=PYTHONPATH=%{_datadir}/trackora|' %{buildroot}%{_userunitdir}/trackora.service

# Install desktop entry
install -m 0644 -D trackora/assets/trackora.desktop %{buildroot}%{_datadir}/applications/trackora.desktop

# Install AppStream metadata
install -m 0644 -D trackora/assets/trackora.metainfo.xml %{buildroot}%{_metainfodir}/trackora.metainfo.xml

# Install GNOME shell extension
mkdir -p %{buildroot}%{_datadir}/gnome-shell/extensions/trackora@samxop123.github.io
cp -rp shell-extension/trackora@samxop123.github.io/* %{buildroot}%{_datadir}/gnome-shell/extensions/trackora@samxop123.github.io/

# Install the app icons (hicolor theme + pixmaps fallback)
install -m 0644 -D trackora/assets/trackora_logo.png %{buildroot}%{_datadir}/pixmaps/trackora.png
for size in 64x64 128x128 256x256 512x512; do
    install -m 0644 -D "trackora/assets/icons/${size}/trackora.png" "%{buildroot}%{_datadir}/icons/hicolor/${size}/apps/trackora.png"
done

%check
desktop-file-validate %{buildroot}%{_datadir}/applications/trackora.desktop
appstream-util validate-relax --nonet %{buildroot}%{_metainfodir}/trackora.metainfo.xml

%post
/bin/touch --no-create %{_datadir}/icons/hicolor &>/dev/null || :
/usr/bin/gtk-update-icon-cache -f -t %{_datadir}/icons/hicolor &>/dev/null || :
%systemd_user_post trackora.service

%preun
%systemd_user_preun trackora.service

%postun
if [ $1 -eq 0 ] ; then
    /usr/bin/gtk-update-icon-cache -f -t %{_datadir}/icons/hicolor &>/dev/null || :
fi
%systemd_user_postun_with_restart trackora.service

%files
%doc README.md CONTRIBUTING.md docs/CHANGELOG.md
%license LICENSE
%{_bindir}/trackora-gui
%{_bindir}/trackora-daemon
%{_datadir}/trackora/
%{_userunitdir}/trackora.service
%{_datadir}/applications/trackora.desktop
%{_metainfodir}/trackora.metainfo.xml
%{_datadir}/gnome-shell/extensions/trackora@samxop123.github.io/
%{_datadir}/pixmaps/trackora.png
%{_datadir}/icons/hicolor/*/apps/trackora.png

%changelog
* Tue Dec 29 2026 SamXop123 <dot_notsam> - 2.5.0-1
- Added Dark-Only Theme System (6 curated dark palettes) in Settings -> General with live switching across all pages and charts.
- Added Distraction Timers & Alerts in Settings -> Tracking with daily per-app limits and desktop notifications.
- Migrated GNOME Shell extension UUID and AppStream ID to trackora@samxop123.github.io and io.github.samxop123.Trackora.

* Wed Dec 02 2026 SamXop123 <dot_notsam> - 2.4.0-1
- App Deep-Dive Modal with window-title breakdown, 7-day trend, peak hours, category overrides, and quick exclude.
- Day-filtered Timeline view (Today / Yesterday) and Settings database backup, JSON export, and JSON import.
- Wired Minimize to Tray, Notifications, Daily Auto-Backup (7-day rotation), and live Polling Interval settings across Linux and Windows.
- Fixed systemd unit entrypoint for source installations and removed unused placeholder settings.

* Sat Oct 10 2026 SamXop123 <dot_notsam> - 2.3.0-1
- Brand new Calendar view: monthly screen-time overview with usage intensity tiers.
- Interactive day details panel with daily app rankings and category breakdowns.
- Smooth month navigation with quick jump-to-today action.
- Streamlined sidebar navigation focusing on core activity analytics.

* Wed Sep 02 2026 SamXop123 <dot_notsam> - 2.2.1-1
- Linux application display name normalization and icon theme resolution fixes (VS Code, Obsidian, Document Viewer, Trackora).

* Sat Aug 15 2026 SamXop123 <dot_notsam> - 2.2.0-1
- High-performance O(N) analytics engine, async icon extraction, Windows High-DPI scaling, and process tracking optimizations.

* Sun Aug 02 2026 SamXop123 <dot_notsam> - 2.1.0-1
- Timeline pagination, icon caching, tray fixes, and desktop tracking QoLs.

* Tue Jul 07 2026 SamXop123 <dot_notsam> - 1.0.0-1
- Official stable v1.0 release.

* Mon Jun 29 2026 SamXop123 <dot_notsam> - 1.0.0rc1-1
- Release Candidate 1 with full packaging polish and fixes.

* Sun Jun 28 2026 SamXop123 <dot_notsam> - 1.0.0b1-1
- Initial release for public beta.
