"""Turns the CFPB's public complaint file into the small data file the page reads.

Usage:
    pip install duckdb
    python3 scripts/build.py path/to/complaints.csv

The file is a free download from https://www.consumerfinance.gov/data-research/consumer-complaints/
"""
import json
import pathlib
import sys

import duckdb

ROOT = pathlib.Path(__file__).resolve().parent.parent


def build(csv_path):
    db = duckdb.connect()
    db.execute((ROOT / "sql/1_load.sql").read_text().replace("$FILE", str(csv_path).replace("'", "''")))
    db.execute((ROOT / "sql/2_signals.sql").read_text())
    rows = lambda query: [list(r) for r in db.execute(query).fetchall()]
    return {
        "through": str(db.execute("SELECT max(received) FROM complaints").fetchone()[0]),
        "count": db.execute("SELECT count(*) FROM complaints").fetchone()[0],
        "signals": rows("SELECT strftime(month, '%Y-%m'), product, issue, now_n, then_n, top_now, top_then, companies FROM signals"),
        "outcomes": rows("SELECT product, issue, closed, money_back, other_fix FROM outcomes ORDER BY ALL"),
        "monthly": rows("SELECT product, issue, strftime(month, '%Y-%m'), n FROM monthly"),
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    data = build(sys.argv[1])
    out = ROOT / "data/complaints.js"
    out.write_text("window.COMPLAINTS = " + json.dumps(data, separators=(",", ":")) + ";\n")
    print(f"{data['count']:,} complaints through {data['through']}, {out.stat().st_size // 1024} KB")
