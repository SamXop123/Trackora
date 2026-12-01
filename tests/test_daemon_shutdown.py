from __future__ import annotations

import datetime
import json
import os
import signal
import sqlite3
import subprocess
import sys
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path


class DaemonShutdownTest(unittest.TestCase):
    @unittest.skipUnless(os.name == "posix", "Requires POSIX signal delivery")
    def test_termination_signals_finalize_the_live_session(self) -> None:
        for signum in (signal.SIGINT, signal.SIGTERM):
            with self.subTest(signum=signum.name), tempfile.TemporaryDirectory() as temp:
                root = Path(temp)
                state = root / 'current_window.json'
                db = root / 'trackora.db'
                now = datetime.datetime.now(datetime.timezone.utc)
                state.write_text(json.dumps({
                    'app': 'fixture.desktop', 'title': 'Test window', 'timestamp': now.isoformat(),
                }), encoding='utf-8')
                process = subprocess.Popen(
                    [sys.executable, '-m', 'trackora', '--state-file', str(state),
                     '--database', str(db), '--interval', '0.1', '--timeout', '30'],
                    env={**os.environ, 'XDG_DATA_HOME': str(root)},
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                )
                try:
                    cutoff = time.monotonic() + 5
                    row = None
                    while time.monotonic() < cutoff and process.poll() is None:
                        if db.is_file():
                            try:
                                with closing(sqlite3.connect(db)) as connection:
                                    row = connection.execute(
                                        'SELECT id, start_time, end_time FROM app_sessions'
                                    ).fetchone()
                            except sqlite3.OperationalError:
                                pass
                            if row:
                                break
                        time.sleep(0.03)
                    if row is None:
                        self.fail('Daemon did not create an active session')
                    self.assertIsNone(row[2])
                    process.send_signal(signum)
                    output, error = process.communicate(timeout=5)
                    with closing(sqlite3.connect(db)) as connection:
                        final = connection.execute(
                            'SELECT start_time, end_time, duration_seconds FROM app_sessions WHERE id = ?',
                            (row[0],),
                        ).fetchone()
                        self.assertEqual(connection.execute('PRAGMA integrity_check').fetchone(), ('ok',))
                    self.assertEqual(process.returncode, 0, output + error)
                    if final is None:
                        self.fail('The active session record is missing after shutdown')
                    self.assertEqual(final[0], row[1])
                    self.assertIsNotNone(final[1], 'The same session must be closed before exit')
                    self.assertGreaterEqual(final[1], final[0])
                    self.assertGreaterEqual(final[2], 0)
                finally:
                    if process.poll() is None:
                        process.kill()
                    process.communicate(timeout=5)
