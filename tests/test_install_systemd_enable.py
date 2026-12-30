from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
INSTALL_SCRIPT = REPO_ROOT / "install.sh"
SERVICE_UNIT = REPO_ROOT / "systemd" / "trackora.service"


def _find_working_bash() -> str | None:
    """Locate a working Bash executable outside or inside Windows environments."""
    candidates: list[str] = []
    which_bash = shutil.which("bash")
    if which_bash and "system32" not in which_bash.lower():
        candidates.append(which_bash)
    git_bash = Path(r"C:\Program Files\Git\bin\bash.exe")
    if git_bash.is_file():
        candidates.append(str(git_bash))
    if which_bash and which_bash not in candidates:
        candidates.append(which_bash)

    for candidate in candidates:
        try:
            proc = subprocess.run(
                [candidate, "-c", "exit 0"],
                capture_output=True,
                text=True,
                timeout=5,
            )
            if proc.returncode == 0:
                return candidate
        except OSError:
            continue
    return None


class InstallSystemdEnableTest(unittest.TestCase):
    _bash: str | None

    @classmethod
    def setUpClass(cls) -> None:
        cls._bash = _find_working_bash()

    def _run_phase4_registration(
        self,
        *,
        initially_active: bool = False,
        enable_exit_code: int = 0,
        start_exit_code: int = 0,
        is_enabled_after_enable: bool = True,
        is_active_after_start: bool = True,
    ) -> tuple[int, str, list[str]]:
        if self._bash is None:
            self.skipTest("Working bash executable is not available in this environment")

        script_text = INSTALL_SCRIPT.read_text(encoding="utf-8").replace("\r\n", "\n")
        marker = "# Reload systemd user daemon so it registers the service"
        idx = script_text.find(marker)
        self.assertNotEqual(idx, -1, "Could not locate Phase 4 systemd registration section")
        phase4_body = script_text[idx:]

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            log_file = root / "systemctl.log"
            state_active = root / "state_active"
            state_enabled = root / "state_enabled"
            if initially_active:
                state_active.write_text("1", encoding="utf-8")

            harness = root / "run_phase4.sh"
            harness.write_text(
                "\n".join(
                    [
                        "#!/usr/bin/env bash",
                        "set -o pipefail",
                        "RED='' GREEN='' YELLOW='' BLUE='' NC='' BOLD=''",
                        "EXT_UUID='trackora@samxop123.github.io'",
                        f"SYSTEMCTL_LOG='{log_file.as_posix()}'",
                        f"STATE_ACTIVE='{state_active.as_posix()}'",
                        f"STATE_ENABLED='{state_enabled.as_posix()}'",
                        "systemctl() {",
                        '    echo "$*" >> "$SYSTEMCTL_LOG"',
                        '    local subcmd="${2:-}"',
                        '    case "$subcmd" in',
                        "        daemon-reload)",
                        "            return 0",
                        "            ;;",
                        "        enable)",
                        f"            if [ {enable_exit_code} -ne 0 ]; then return {enable_exit_code}; fi",
                        f"            if [ {1 if is_enabled_after_enable else 0} -eq 1 ]; then touch \"$STATE_ENABLED\"; fi",
                        "            return 0",
                        "            ;;",
                        "        start|restart)",
                        f"            if [ {start_exit_code} -ne 0 ]; then return {start_exit_code}; fi",
                        f"            if [ {1 if is_active_after_start else 0} -eq 1 ]; then touch \"$STATE_ACTIVE\"; else rm -f \"$STATE_ACTIVE\"; fi",
                        "            return 0",
                        "            ;;",
                        "        is-active)",
                        '            [ -f "$STATE_ACTIVE" ] && return 0 || return 1',
                        "            ;;",
                        "        is-enabled)",
                        '            [ -f "$STATE_ENABLED" ] && return 0 || return 1',
                        "            ;;",
                        "        *)",
                        "            return 0",
                        "            ;;",
                        "    esac",
                        "}",
                        "gnome-extensions() { return 0; }",
                        "journalctl() { echo 'mock journal log'; return 0; }",
                        "sleep() { :; }",
                        phase4_body,
                    ]
                ),
                encoding="utf-8",
                newline="\n",
            )

            proc = subprocess.run(
                [self._bash, str(harness)],
                capture_output=True,
                text=True,
                timeout=10,
            )
            calls = (
                log_file.read_text(encoding="utf-8").splitlines()
                if log_file.exists()
                else []
            )
            return proc.returncode, proc.stdout + proc.stderr, calls

    def test_service_unit_declares_install_target(self) -> None:
        unit_text = SERVICE_UNIT.read_text(encoding="utf-8")
        self.assertIn("[Install]", unit_text)
        self.assertIn("WantedBy=graphical-session.target", unit_text)

    def test_install_script_passes_bash_syntax_check(self) -> None:
        if self._bash is None:
            self.skipTest("Working bash executable is not available in this environment")

        normalized = INSTALL_SCRIPT.read_text(encoding="utf-8").replace("\r\n", "\n")
        with tempfile.TemporaryDirectory() as tmp:
            copy_path = Path(tmp) / "install.sh"
            copy_path.write_text(normalized, encoding="utf-8", newline="\n")
            proc = subprocess.run(
                [self._bash, "-n", str(copy_path)],
                capture_output=True,
                text=True,
                timeout=5,
            )
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)

    def test_fresh_install_reloads_enables_starts_and_verifies_service(self) -> None:
        code, output, calls = self._run_phase4_registration(initially_active=False)

        self.assertEqual(code, 0, output)
        self.assertEqual(
            calls,
            [
                "--user daemon-reload",
                "--user enable trackora.service",
                "--user is-active --quiet trackora.service",
                "--user start trackora.service",
                "--user is-active --quiet trackora.service",
                "--user is-enabled --quiet trackora.service",
            ],
        )

    def test_upgrade_with_running_service_enables_and_restarts_service(self) -> None:
        code, output, calls = self._run_phase4_registration(initially_active=True)

        self.assertEqual(code, 0, output)
        self.assertEqual(
            calls,
            [
                "--user daemon-reload",
                "--user enable trackora.service",
                "--user is-active --quiet trackora.service",
                "--user restart trackora.service",
                "--user is-active --quiet trackora.service",
                "--user is-enabled --quiet trackora.service",
            ],
        )

    def test_enable_failure_aborts_before_starting_service(self) -> None:
        code, output, calls = self._run_phase4_registration(enable_exit_code=1)

        self.assertEqual(code, 1)
        self.assertIn("Failed to enable trackora.service", output)
        self.assertEqual(
            calls,
            [
                "--user daemon-reload",
                "--user enable trackora.service",
            ],
        )

    def test_health_check_fails_if_service_is_not_enabled(self) -> None:
        code, output, calls = self._run_phase4_registration(is_enabled_after_enable=False)

        self.assertEqual(code, 1)
        self.assertIn("not enabled and active", output)
        self.assertIn("--user is-enabled --quiet trackora.service", calls)
