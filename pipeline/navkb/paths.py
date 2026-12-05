"""Paths used by the pipeline. Everything is relative to the repository root."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# Data pack: READ-ONLY and internal (never copied elsewhere).
DATA_DIR = ROOT / "docs" / "case" / "data"
CANTONAL_TABLE = DATA_DIR / "02_Cantonal_table.xlsx"
SOURCES_METADATA = DATA_DIR / "04_Sources_metadata.xlsx"

# Working outputs (gitignored).
BUILD_DIR = ROOT / "pipeline" / "build"
TEXT_DIR = BUILD_DIR / "text"
VALIDATION_REPORT = BUILD_DIR / "validation.json"

# Hand-written inputs (versioned).
SEEDS_DIR = ROOT / "pipeline" / "seeds"
SEED_CONFLICTS = SEEDS_DIR / "conflicts.json"
SEED_RELEASE = SEEDS_DIR / "release.json"
PROPOSALS_DIR = ROOT / "pipeline" / "proposals"

# The only pipeline output that the app imports.
KNOWLEDGE_JSON = ROOT / "src" / "knowledge" / "knowledge.json"


def data_relative(path: Path) -> str:
    """Path of a data-pack file as written in knowledge.json (relative to docs/case/data/)."""
    return path.resolve().relative_to(DATA_DIR.resolve()).as_posix()
