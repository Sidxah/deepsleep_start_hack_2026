"""Steps 1-7 of pipeline 1 in one command: `bun run kb:build`.

extract (PDF text) -> excel (cantonal table, sources) -> conflicts (detected + seeded) -> validate
-> write src/knowledge/knowledge.json. `bun run kb:build` then runs `kb:check` (zod gate).

The file is deterministic: keys sorted, 2-space indent, UTF-8, one final line break, no timestamp.
Building twice from the same pack and seeds gives the same bytes (`git diff --exit-code`).
Nothing is written when the validator reports an issue.
"""

from __future__ import annotations

import json

from . import validate
from .paths import KNOWLEDGE_JSON, ROOT, VALIDATION_REPORT


def serialise(kb: dict) -> str:
    return json.dumps(kb, indent=2, ensure_ascii=False, sort_keys=True) + "\n"


def main(argv: list[str]) -> int:
    kb, issues = validate.run()  # extracts, assembles, validates, writes validation.json
    validate.print_summary(kb, issues)
    if issues:
        print(f"build STOPPED: knowledge.json not written, see {VALIDATION_REPORT.relative_to(ROOT)}")
        return 1
    text = serialise(kb)
    previous = KNOWLEDGE_JSON.read_text(encoding="utf-8") if KNOWLEDGE_JSON.exists() else None
    KNOWLEDGE_JSON.write_text(text, encoding="utf-8")
    state = "unchanged" if previous == text else "written"
    codes = [row["code"] for row in kb["cantonPermissions"].values()]
    print(
        f"build: {KNOWLEDGE_JSON.relative_to(ROOT)} {state} "
        f"({len(text.encode('utf-8'))} bytes, knowledge {kb['knowledgeVersion']}, "
        f"{len(codes)} permissions Y{codes.count('Y')}/N{codes.count('N')}/F{codes.count('F')}, "
        f"{len(kb['conflicts'])} conflicts, {len(kb['rules'])} rules)"
    )
    return 0
