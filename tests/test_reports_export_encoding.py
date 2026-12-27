from __future__ import annotations

import ast
import csv
import io
import json
import unittest
from pathlib import Path

_REPORTS = (
    Path(__file__).resolve().parents[1]
    / "trackora" / "gui" / "pages" / "reports.py"
)


def _handler(name: str) -> ast.FunctionDef:
    tree = ast.parse(_REPORTS.read_text(encoding="utf-8"))
    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef) and node.name == name:
            return node
    raise AssertionError(f"{name} not found in reports.py")


def _open_encoding(handler: ast.FunctionDef) -> str | None:
    for node in ast.walk(handler):
        if isinstance(node, ast.Call) and getattr(node.func, "id", None) == "open":
            for keyword in node.keywords:
                if keyword.arg == "encoding":
                    return ast.literal_eval(keyword.value)
    return None


class ReportsExportEncodingTest(unittest.TestCase):
    """#38: exports must not depend on the OS locale encoding.

    The handlers live behind PySide6 widgets, so pin the encoding at the
    call site; the round-trip checks below cover what those encodings do
    with non-cp1252 app names.
    """

    def test_csv_export_opens_utf8_sig(self) -> None:
        self.assertEqual(_open_encoding(_handler("_export_csv")), "utf-8-sig")

    def test_json_export_opens_utf8_and_keeps_unicode(self) -> None:
        handler = _handler("_export_json")
        self.assertEqual(_open_encoding(handler), "utf-8")
        dump_kwargs = {
            keyword.arg: ast.literal_eval(keyword.value)
            for node in ast.walk(handler)
            if isinstance(node, ast.Call)
            and getattr(node.func, "attr", None) == "dump"
            for keyword in node.keywords
        }
        self.assertIs(dump_kwargs.get("ensure_ascii"), False)

    def test_non_cp1252_names_round_trip(self) -> None:
        name = "アプリ 🎧 Привет"
        buffer = io.BytesIO()
        wrapper = io.TextIOWrapper(buffer, encoding="utf-8-sig", newline="")
        csv.writer(wrapper).writerow([name, 60])
        wrapper.flush()
        raw = buffer.getvalue()
        wrapper.detach()
        self.assertTrue(raw.startswith(b"\xef\xbb\xbf"))
        self.assertIn(name, raw.decode("utf-8-sig"))

        payload = json.dumps({"name": name}, ensure_ascii=False)
        self.assertIn(name, payload)
        self.assertEqual(json.loads(payload)["name"], name)


if __name__ == "__main__":
    unittest.main()
