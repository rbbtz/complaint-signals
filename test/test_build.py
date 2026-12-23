import csv
import pathlib
import sys
import tempfile
import unittest

try:
    import duckdb  # noqa: F401
except ImportError:
    raise unittest.SkipTest("duckdb is not installed")

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
from build import build

HEAD = ["Date received", "Product", "Sub-product", "Issue", "Company", "Company response to consumer"]
P = "Money transfer, virtual currency, or money service"
W = "Mobile or digital wallet"


class Build(unittest.TestCase):
    def test_removes_the_company_that_moved_most(self):
        rows = [["2025-11-10", P, W, "Lost money", c, "Closed with explanation"] for c in ["A"] * 10 + ["B"] * 10]
        rows += [["2026-11-10", P, W, "Lost money", c, "Closed with monetary relief"] for c in ["A"] * 40 + ["B"] * 12]
        rows += [["2026-12-02", P, W, "Lost money", "A", "In progress"], ["2026-11-10", "Mortgage", "Other", "Lost money", "A", ""]]
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "c.csv"
            with path.open("w", newline="") as f:
                csv.writer(f).writerows([HEAD, *rows])
            data = build(path)
        self.assertEqual(data["count"], 73)
        latest = [r for r in data["signals"] if r[0] == "2026-11"]
        self.assertEqual(latest, [["2026-11", W, "Lost money", 52, 20, 40, 10, 2]])


if __name__ == "__main__":
    unittest.main()
