"""Build the SQLite file used by the external-rule userscript loader.

Run with the project's conda environment, for example:

    conda run -n py3_10 python userscript/data/build_external_database.py

The generated database is deliberately self-contained: it includes the reviewed
graduation seed, the 24 department rules, official source metadata, parsed
curriculum rows, and parser-status audit tables.
"""

from __future__ import annotations

import argparse
import sqlite3
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DEFAULT_DB = ROOT / "graduation-rules.sqlite"
DEFAULT_SQL = (
    ROOT / "graduation-rules.sql",
    ROOT / "graduation-rules-departments.sql",
    ROOT / "official-source-catalog.sql",
    ROOT / "curriculum-courses.sql",
    ROOT / "curriculum-year-totals.sql",
    ROOT / "curriculum-document-status.sql",
)


def build(destination: Path, sql_files: tuple[Path, ...]) -> None:
    destination = destination.resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        prefix=destination.stem + ".", suffix=".tmp", dir=destination.parent, delete=False
    ) as handle:
        temporary = Path(handle.name)

    try:
        connection = sqlite3.connect(temporary)
        try:
            connection.execute("PRAGMA foreign_keys = ON")
            for sql_file in sql_files:
                if not sql_file.is_file():
                    raise FileNotFoundError(sql_file)
                connection.executescript(sql_file.read_text(encoding="utf-8"))
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS database_metadata (
                  key TEXT PRIMARY KEY,
                  value TEXT NOT NULL
                );
                INSERT OR REPLACE INTO database_metadata(key, value)
                  VALUES ('schema_version', 'cgu-external-rules-v1');
                INSERT OR REPLACE INTO database_metadata(key, value)
                  VALUES ('source', 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531');
                """
            )
            connection.commit()
            connection.execute("VACUUM")
        finally:
            connection.close()
        temporary.replace(destination)
    except Exception:
        temporary.unlink(missing_ok=True)
        raise


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_DB)
    parser.add_argument("--sql", type=Path, nargs="*", default=DEFAULT_SQL)
    args = parser.parse_args()
    build(args.output, tuple(path if path.is_absolute() else ROOT / path for path in args.sql))
    with sqlite3.connect(args.output) as connection:
        tables = connection.execute(
            "SELECT count(*) FROM sqlite_master WHERE type = 'table'"
        ).fetchone()[0]
        rules = connection.execute("SELECT count(*) FROM graduation_rules").fetchone()[0]
        courses = connection.execute("SELECT count(*) FROM curriculum_courses").fetchone()[0]
    print(f"built {args.output} ({tables} tables, {rules} rules, {courses} curriculum rows)")


if __name__ == "__main__":
    main()
