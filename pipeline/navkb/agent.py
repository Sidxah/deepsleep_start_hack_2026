"""Knowledge-base agent: a button in the app asks it whether the source files changed (decisions D30, D31).

    python -m navkb agent --serve [--port 8766]    local service for the /kb-agent page (127.0.0.1 only)
    python -m navkb agent                          one check, printed as JSON

A file has changed when its sha256 differs from the one recorded in src/knowledge/knowledge.json
(`sources[].sha256`, and `sourcesSha256` for the metadata workbook): the knowledge base itself records
which version of each file it was built from, so the agent keeps no state of its own.

What the agent does on a change:
  - cantonal table: no model. The candidate built from the new table gives the exact rows that changed.
  - changed PDF: a language model (Nebius, agent_llm.py) reads what changed on each page (old text from a
    snapshot taken while the file still matched the knowledge base, new text extracted again) and the rule
    rows that cite those pages, and proposes keep / modify / retire / add / review per rule. Code checks every
    proposed row against the new text (validator); rejected rows are shown with the reason.
  - PDF that is not a source yet: the model lists the established rules it would change, with a passage
    checked verbatim on its page. Nothing can be applied before a human adds the metadata row.
Then a candidate knowledge base is built from the new files and the accepted rows, in a child process, and
the agent answers with one verdict:
  unchanged       no file changed: nothing is done.
  no_rule_change  a file changed but no permission, conflict or rule changes: knowledge.json is untouched.
  proposal        rows change: a proposal (format of update.py, with the gold eval before and after) waits
                  for a human to apply it (D8). The model never applies anything.
  review_needed   a human must read: the validator still fails, the model answered "review", a proposed row
                  was rejected, the model was unavailable, or a new document would change established rules.

Never writes the data pack. Writes knowledge.json, pipeline/proposals/ and pipeline/review/decisions.csv
only in apply(), with the name of the person who approves. Logs nothing; answers hold ids, paths, hashes,
short quotes, the model's one-line reasons and validator messages.
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Callable

from . import agent_llm, llm, update
from .candidate import sources_fingerprint
from .metadata import cell_text, sha256_of
from .paths import BUILD_DIR, DATA_DIR, DECISIONS_CSV, KNOWLEDGE_JSON, PROPOSALS_DIR, ROOT, UPDATES_DIR, display
from .validate import Evidence, rule_citations

PDF_FOLDER = "01_Official_documents"
METADATA_FILE = "04_Sources_metadata.xlsx"
SNAPSHOT = BUILD_DIR / "agent" / "pages-text.json"
DEFAULT_PORT = 8766
LOCAL_ORIGIN = re.compile(r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$")
PROPOSAL_ID = re.compile(r"^\d{4}-\d{2}-\d{2}-agent$")
MAX_ISSUES = 50

Ask = Callable[[str, str], tuple[dict, dict]]


class AgentError(update.UpdateError):
    pass


# ───────────────────────────── Scan: sha256 against knowledge.json ─────────────────────────────


def _load(knowledge: Path) -> dict:
    return json.loads(knowledge.read_text(encoding="utf-8"))


def _cited_by(kb: dict) -> dict[str, list[dict]]:
    """docId -> the citations of rules that point to it (rule id + page)."""
    cited: dict[str, list[dict]] = {}
    for rule in kb.get("rules", []):
        for citation in rule_citations(rule):
            cited.setdefault(citation.get("docId"), []).append({"ruleId": rule["id"], "page": citation.get("page")})
    return cited


def scan(data_dir: Path = DATA_DIR, knowledge: Path = KNOWLEDGE_JSON) -> dict:
    """Status of every tracked file: unchanged / modified / missing / new (a PDF that is not a source)."""
    kb = _load(knowledge)
    cited = _cited_by(kb)
    files = []
    sources = [source for source in kb["sources"] if source.get("file") and source.get("sha256")]
    for source in sorted(sources, key=lambda item: item["file"]):
        path = data_dir / source["file"]
        current = sha256_of(path) if path.exists() else None
        status = "missing" if current is None else "unchanged" if current == source["sha256"] else "modified"
        is_table = source["file"].endswith(".xlsx")
        files.append(
            {
                "file": source["file"],
                "sourceId": source["id"],
                "kind": "table" if is_table else "pdf",
                "status": status,
                "sha256": current,
                "knownSha256": source["sha256"],
                "citedBy": len(kb.get("cantonPermissions", {})) if is_table else len({c["ruleId"] for c in cited.get(source["id"], [])}),
            }
        )
    metadata = data_dir / METADATA_FILE
    if metadata.exists():
        same = sources_fingerprint(sources, metadata) == kb.get("sourcesSha256")
        status, current = ("unchanged" if same else "modified"), sha256_of(metadata)
    else:
        status, current = "missing", None
    files.append({"file": METADATA_FILE, "sourceId": None, "kind": "metadata", "status": status, "sha256": current, "knownSha256": None, "citedBy": len(sources)})
    known = {source["file"] for source in sources}
    for path in sorted((data_dir / PDF_FOLDER).glob("*.pdf")):
        relative = f"{PDF_FOLDER}/{path.name}"
        if relative not in known:
            files.append({"file": relative, "sourceId": None, "kind": "pdf", "status": "new", "sha256": sha256_of(path), "knownSha256": None, "citedBy": 0})
    return {"knowledgeVersion": kb["knowledgeVersion"], "files": files}


# ───────────────────────────── Pages of a PDF ─────────────────────────────


def page_texts(path: Path) -> list[str]:
    """Text of each page, extracted exactly as pipeline 1 does (extract_pdf: reading order, footers)."""
    import pymupdf  # local import: scan() does not need it

    from . import extract_pdf

    with pymupdf.open(path) as pdf:
        footers = extract_pdf.footer_keys(pdf)
        return [extract_pdf.page_text(page, footers) for page in pdf]


def _read_snapshot(snapshot: Path) -> dict:
    return json.loads(snapshot.read_text(encoding="utf-8")) if snapshot.exists() else {}


def remember_pages(files: list[dict], data_dir: Path = DATA_DIR, snapshot: Path = SNAPSHOT) -> None:
    """Page texts of every PDF that still matches the knowledge base, kept to compare a later version
    (pipeline/build/, gitignored, like pipeline/build/text/)."""
    known = _read_snapshot(snapshot)
    changed = False
    for item in files:
        if item["kind"] == "pdf" and item["status"] == "unchanged" and known.get(item["sourceId"], {}).get("sha256") != item["sha256"]:
            known[item["sourceId"]] = {"sha256": item["sha256"], "pages": page_texts(data_dir / item["file"])}
            changed = True
    if changed:
        snapshot.parent.mkdir(parents=True, exist_ok=True)
        snapshot.write_text(json.dumps(known, ensure_ascii=False) + "\n", encoding="utf-8")


def old_pages(item: dict, snapshot: Path) -> list[str] | None:
    """Page texts of the version the knowledge base was built from; None without a snapshot."""
    before = _read_snapshot(snapshot).get(item["sourceId"])
    return before["pages"] if before and before["sha256"] == item["knownSha256"] else None


def changed_pages(item: dict, data_dir: Path, snapshot: Path) -> list[int] | None:
    """Pages (base 1) whose text differs from the snapshot of the knowledge-base version; None without a snapshot."""
    before = old_pages(item, snapshot)
    if before is None:
        return None
    after = page_texts(data_dir / item["file"])
    count = max(len(before), len(after))
    return [i + 1 for i in range(count) if i >= len(before) or i >= len(after) or before[i] != after[i]]


# ───────────────────────────── Child processes: same pipeline, own build folder ─────────────────────────────


def _child(folder: Path, data_dir: Path, args: list[str], extra: dict[str, str] | None = None) -> int:
    env = {
        **os.environ,
        "NAVKB_DATA_DIR": str(data_dir),
        "NAVKB_BUILD_DIR": str(folder / "build"),
        "NAVKB_VALIDATION_REPORT": str(folder / "validation.json"),
        "PYTHONPATH": str(ROOT / "pipeline"),
        "PYTHONIOENCODING": "utf-8",  # Windows pipes default to cp1252
        **(extra or {}),
    }
    env.pop("NAVKB_CANTONAL_TABLE", None)  # the table is the one in the data folder
    child = subprocess.run(
        [sys.executable, "-m", "navkb", *args], cwd=ROOT, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace"
    )
    with (folder / "candidate.log").open("a", encoding="utf-8") as log:
        log.write(f"$ navkb {' '.join(args[:1])}\n{child.stdout}{child.stderr}\n")
    return child.returncode


def _candidate(folder: Path, data_dir: Path, rows: Path | None = None) -> tuple[Path, int]:
    """Build a candidate knowledge base from the current files (and the proposal's rule rows when given)."""
    candidate = folder / "candidate" / "knowledge.json"
    extra = {"NAVKB_PROPOSALS_DIR": str(rows / "proposals"), "NAVKB_DECISIONS_CSV": str(rows / "decisions.csv")} if rows else None
    return candidate, _child(folder, data_dir, ["candidate", str(candidate)], extra)


def _evidence(text_dir: Path, table: Path) -> Evidence:
    """The NEW text of the PDFs (extracted into the proposal folder) and the cells of the current table."""
    import openpyxl

    index = {entry["docId"]: entry for entry in json.loads((text_dir / "index.json").read_text(encoding="utf-8"))}
    workbook = openpyxl.load_workbook(table, data_only=True, read_only=False)
    headers: dict[str, dict[str, int]] = {}

    def table_cell(sheet: str, row: int, column: str) -> str | None:
        if sheet not in workbook.sheetnames:
            return None
        worksheet = workbook[sheet]
        if sheet not in headers:
            headers[sheet] = {cell_text(cell.value): i + 1 for i, cell in enumerate(worksheet[1])}
        if column not in headers[sheet] or not 1 <= row <= worksheet.max_row:
            return None
        return cell_text(worksheet.cell(row=row, column=headers[sheet][column]).value)

    def page_text(doc_id: str, page: int) -> str:
        return (text_dir / doc_id / f"p{page:03d}.txt").read_text(encoding="utf-8")

    return Evidence(page_text=page_text, page_counts={doc: entry["pages"] for doc, entry in index.items()}, table_cell=table_cell, table_file=table.name)


# ───────────────────────────── The model's reading (D31) ─────────────────────────────


class _Reader:
    """Calls the model and keeps what the page shows about it: model, seconds, tokens, error."""

    def __init__(self, ask: Ask) -> None:
        self.ask, self.calls, self.error = ask, [], None

    def __call__(self, system: str, user: str) -> dict | None:
        if self.error:
            return None
        try:
            answer, meta = self.ask(system, user)
        except llm.LlmError as error:
            self.error = error.kind
            return None
        self.calls.append(meta)
        return answer

    def summary(self) -> dict | None:
        if not self.calls:
            return None
        tokens = [(call.get("promptTokens") or 0) + (call.get("completionTokens") or 0) for call in self.calls]
        return {"model": self.calls[0].get("model"), "calls": len(self.calls), "seconds": round(sum(c.get("seconds") or 0 for c in self.calls), 1), "tokens": sum(tokens)}


def _read_changed_pdf(read: _Reader, item: dict, pages: list[int] | None, old: list[str] | None, kb: dict, sources: dict, text_dir: Path) -> tuple[list[dict], set[str]]:
    """Ask the model about the changed pages of one source; returns its raw changes and the rules it was asked about."""
    sid = item["sourceId"]
    count = json.loads((text_dir / sid / "index.json").read_text(encoding="utf-8"))["pages"]
    pages = pages if pages is not None else list(range(1, count + 1))  # no snapshot: every page, without the old text
    raw: list[dict] = []
    asked: set[str] = set()
    for block in agent_llm.blocks([p for p in pages if p <= count], agent_llm.MAX_PAGES_CHANGED):
        texts = {
            page: (old[page - 1] if old is not None and page <= len(old) else None, (text_dir / sid / f"p{page:03d}.txt").read_text(encoding="utf-8"))
            for page in block
        }
        rules = [rule for rule in kb["rules"] if any(c.get("docId") == sid and c.get("page") in block for c in rule_citations(rule))]
        answer = read(agent_llm.SYSTEM_CHANGES, agent_llm.changes_prompt(sources.get(sid, {"id": sid}), texts, rules, kb["rules"]))
        if answer is None:
            break
        asked |= {rule["id"] for rule in rules}
        raw += [change for change in answer.get("changes", []) if isinstance(change, dict)] if isinstance(answer.get("changes"), list) else []
    return raw, asked


def _read_new_pdf(read: _Reader, path: Path, kb: dict) -> list[dict]:
    """Ask the model which established rules a document that is not a source would change."""
    texts = page_texts(path)
    rules_by_id = {rule["id"]: rule for rule in kb["rules"]}
    impacts: list[dict] = []
    for block in agent_llm.blocks(list(range(1, len(texts) + 1)), agent_llm.PAGES_PER_CALL):
        answer = read(agent_llm.SYSTEM_IMPACTS, agent_llm.impacts_prompt(path.name, {p: texts[p - 1] for p in block}, kb["rules"]))
        if answer is None:
            break
        impacts += agent_llm.check_impacts(answer, rules_by_id, lambda page: texts[page - 1] if 1 <= page <= len(texts) else None)
    return impacts


# ───────────────────────────── Check: candidate, diff, verdict ─────────────────────────────


def _finish(result: dict, started: float, read: _Reader | None = None) -> dict:
    if read is not None:
        result["llm"] = read.summary()
        result["llmError"] = read.error
    result["seconds"] = round(time.monotonic() - started, 1)
    return result


def check(
    data_dir: Path = DATA_DIR,
    knowledge: Path = KNOWLEDGE_JSON,
    root: Path = UPDATES_DIR,
    snapshot: Path = SNAPSHOT,
    run_eval: bool = True,
    date: str | None = None,
    ask: Ask = llm.ask_json,
    proposals_dir: Path = PROPOSALS_DIR,
    decisions_csv: Path = DECISIONS_CSV,
) -> dict:
    started = time.monotonic()
    scanned = scan(data_dir, knowledge)
    files = scanned["files"]
    remember_pages(files, data_dir, snapshot)
    result = {
        **scanned,
        "verdict": "unchanged",
        "newFiles": [item["file"] for item in files if item["status"] == "new"],
        "changedPages": {},
        "rulesOnChangedPages": [],
        "issues": [],
        "proposal": None,
        "changes": [],
        "impacts": [],
        "llm": None,
        "llmError": None,
    }
    changed = [item for item in files if item["status"] in ("modified", "missing")]
    if not changed and not result["newFiles"]:
        return _finish(result, started)

    kb = _load(knowledge)
    cited = _cited_by(kb)
    read = _Reader(ask)
    date = date or dt.date.today().isoformat()
    folder = root / f"{date}-agent"
    if folder.exists():
        shutil.rmtree(folder)
    folder.mkdir(parents=True)

    # Which new PDFs are sources now (a human added their metadata row)? The pipeline reads the metadata.
    sources = {source["id"]: source for source in kb["sources"]}
    metadata_changed = any(item["kind"] == "metadata" and item["status"] == "modified" for item in files)
    if metadata_changed and _child(folder, data_dir, ["excel"]) == 0:
        sources = {source["id"]: source for source in json.loads((folder / "build" / "excel.json").read_text(encoding="utf-8"))["sources"]}
    by_file = {source.get("file"): source for source in sources.values()}

    pdfs = [item for item in changed if item["kind"] == "pdf" and item["status"] == "modified"]
    new_sources = [dict(item, sourceId=by_file[item["file"]]["id"]) for item in files if item["status"] == "new" and item["file"] in by_file]
    not_sources = [item for item in files if item["status"] == "new" and item["file"] not in by_file]

    # A PDF that is not a source: what would it change? (nothing applicable)
    for item in not_sources:
        result["impacts"] += [dict(impact, file=item["file"]) for impact in _read_new_pdf(read, data_dir / item["file"], kb)]

    if not changed:
        shutil.rmtree(folder)
        result["verdict"] = "review_needed" if any(impact["verified"] for impact in result["impacts"]) else "no_rule_change"
        return _finish(result, started, read)

    # Changed PDFs and new sources: the model reads the new text, code checks every row it proposes.
    raw_changes: list[dict] = []
    asked: set[str] = set()
    if pdfs or new_sources:
        if _child(folder, data_dir, ["extract"]) != 0:
            raise AgentError(f"the text extraction failed: see {display(folder / 'candidate.log')}")
        text_dir = folder / "build" / "text"
        for item in pdfs:
            pages = changed_pages(item, data_dir, snapshot)
            if pages is not None:
                result["changedPages"][item["sourceId"]] = pages
                result["rulesOnChangedPages"] += [c["ruleId"] for c in cited.get(item["sourceId"], []) if c["page"] in pages]
            more, ids = _read_changed_pdf(read, item, pages, old_pages(item, snapshot), kb, sources, text_dir)
            raw_changes += more
            asked |= ids
        for item in new_sources:
            impacts = _read_new_pdf(read, data_dir / item["file"], kb)
            result["impacts"] += [dict(impact, file=item["file"]) for impact in impacts]
            impacted = sorted({impact["page"] for impact in impacts if impact["verified"]})
            if impacted:
                more, ids = _read_changed_pdf(read, item, impacted, None, kb, sources, text_dir)
                raw_changes += more
                asked |= ids
        if raw_changes or asked:
            evidence = _evidence(text_dir, data_dir / "02_Cantonal_table.xlsx")
            rules_by_id = {rule["id"]: rule for rule in kb["rules"]}
            checked = agent_llm.check_changes({"changes": raw_changes}, rules_by_id, asked, sources, evidence, agent_llm.allowed_pairs(kb["rules"]))
            result["changes"] = agent_llm.public(checked)
        else:
            checked = []
    else:
        checked = []
    result["rulesOnChangedPages"] = sorted(set(result["rulesOnChangedPages"]))

    # Candidate: the new files + the accepted rule rows (a copy of pipeline/proposals/ in the proposal folder).
    rows = None
    if any(change["accepted"] and change["action"] in ("modify", "retire", "add") for change in checked):
        rows = folder / "rows"
        shutil.copytree(proposals_dir, rows / "proposals")
        if decisions_csv.exists():
            shutil.copy(decisions_csv, rows / "decisions.csv")
        else:
            (rows / "decisions.csv").write_text("id,decision,reviewedBy,reviewedAt,comment\n", encoding="utf-8")
        agent_llm.write_rows(rows / "proposals", checked)
    candidate, code = _candidate(folder, data_dir, rows)
    report_file = folder / "validation.json"
    model_read = bool(read.calls) and not read.error
    needs_reader = bool(
        any(change["action"] == "review" or not change["accepted"] for change in result["changes"])
        or any(impact["verified"] for impact in result["impacts"])
        # no reading by the model: a quote still found does not prove the rule unchanged (D17), a human re-reads
        or (pdfs and not model_read and (result["rulesOnChangedPages"] or len(result["changedPages"]) < len(pdfs)))
    )
    if code != 0:
        if not report_file.exists():
            raise AgentError(f"the candidate build failed: see {display(folder / 'candidate.log')}")
        report = json.loads(report_file.read_text(encoding="utf-8"))
        result["verdict"] = "review_needed"
        result["issues"] = [{"id": i["id"], "check": i["check"], "message": i["message"]} for i in report["issues"][:MAX_ISSUES]]
        result["issueCount"] = report["issueCount"]
        return _finish(result, started, read)

    before, after = kb, _load(candidate)
    details = update._diff(before, after)
    if not (details["permissions"] or details["conflictsAdded"] or details["conflictsRemoved"] or details["rules"]):
        shutil.rmtree(folder)  # nothing to apply: leave nothing behind
        result["verdict"] = "review_needed" if needs_reader else "no_rule_change"
        return _finish(result, started, read)

    empty = {"passed": 0, "total": 0, "safetyErrors": 0, "safetyDetails": []}
    source_ids = [item["sourceId"] for item in changed if item["sourceId"]]
    if details["rules"]:
        ids = [item["ruleId"] for item in details["rules"]]
        shown = ", ".join(ids[:5]) + (" ..." if len(ids) > 5 else "")
        docs = ", ".join(sorted({*result["changedPages"], *(item["sourceId"] for item in new_sources)})) or "-"
        details["summary"] = {
            "de": f"Neue Quellenversion ({docs}): {len(details['permissions'])} Tabellenzeile(n) und {len(ids)} Regel(n) geändert ({shown}).",
            "fr": f"Nouvelle version de source ({docs}) : {len(details['permissions'])} ligne(s) du tableau et {len(ids)} règle(s) modifiée(s) ({shown}).",
        }
    proposal = {
        "id": folder.name,
        "detectedAt": date,
        "sourceId": source_ids[0] if source_ids else "T01",
        "changeKind": "new_version",
        "diff": details["rules"],
        "testsBefore": update._eval(knowledge, folder / "eval-before") if run_eval else empty,
        "testsAfter": update._eval(candidate, folder / "eval-after") if run_eval else empty,
        "status": "proposed",
        "details": details,
        "agent": {"changes": result["changes"], "llm": read.summary(), "rowsChanged": rows is not None},
    }
    (folder / "proposal.json").write_text(json.dumps(proposal, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (folder / "PROPOSAL.md").write_text(update._markdown(proposal) + _markdown_changes(result["changes"]), encoding="utf-8")
    result["verdict"] = "proposal"
    result["proposal"] = {
        "id": proposal["id"],
        "permissions": details["permissions"],
        "conflictsAdded": details["conflictsAdded"],
        "conflictsRemoved": details["conflictsRemoved"],
        "rules": [item["ruleId"] for item in details["rules"]],
        "testsBefore": proposal["testsBefore"],
        "testsAfter": proposal["testsAfter"],
    }
    return _finish(result, started, read)


def _markdown_changes(changes: list[dict]) -> str:
    if not changes:
        return ""
    lines = ["", "## Rule rows read by the model (D31), checked by the validator", ""]
    for change in changes:
        state = "accepted" if change["accepted"] else "REJECTED: " + "; ".join(change.get("messages") or [])
        lines.append(f"- {change['action']} {change['ruleId']}: {(change.get('reason') or {}).get('de', '')} ({state})")
    return "\n".join(lines) + "\n"


# ───────────────────────────── Apply: a named human ─────────────────────────────


def apply(
    proposal_id: str,
    approved_by: str,
    root: Path = UPDATES_DIR,
    knowledge: Path = KNOWLEDGE_JSON,
    proposals_dir: Path = PROPOSALS_DIR,
    decisions_csv: Path = DECISIONS_CSV,
    date: str | None = None,
) -> str:
    """A human applies a proposal of the agent (update.apply refuses a safety error or a missing name).
    Rule rows changed by the proposal are copied to pipeline/proposals/ and approved in decisions.csv with the
    approver's name, so a full rebuild keeps them."""
    if not PROPOSAL_ID.match(proposal_id or ""):
        raise AgentError("unknown proposal id")
    folder = root / proposal_id
    if not (folder / "proposal.json").exists():
        raise AgentError(f"proposal {proposal_id} not found: run the check again")
    date = date or dt.date.today().isoformat()
    version = update.apply(folder, approved_by, target=knowledge, date=date)
    proposal = json.loads((folder / "proposal.json").read_text(encoding="utf-8"))
    changed = {item["ruleId"]: item["after"] is not None for item in proposal["diff"]}
    rows = folder / "rows" / "proposals"
    if changed and rows.exists():
        for path in rows.glob("*.jsonl"):
            shutil.copy(path, proposals_dir / path.name)
        _approve(decisions_csv, changed, approved_by.strip(), date, proposal_id)
        kb = _load(knowledge)
        for rule in kb["rules"]:
            if changed.get(rule["id"]):
                rule.update(reviewStatus="approved", reviewedBy=approved_by.strip(), reviewedAt=date)
        from .build import serialise

        knowledge.write_text(serialise(kb), encoding="utf-8")
    return version


def _approve(path: Path, changed: dict[str, bool], by: str, date: str, proposal_id: str) -> None:
    columns = ["id", "decision", "reviewedBy", "reviewedAt", "comment"]
    rows = []
    if path.exists():
        with path.open(encoding="utf-8", newline="") as handle:
            rows = [row for row in csv.DictReader(handle) if row["id"] not in changed]
    rows += [{"id": rule_id, "decision": "approve", "reviewedBy": by, "reviewedAt": date, "comment": f"knowledge-base agent {proposal_id}"} for rule_id, kept in sorted(changed.items()) if kept]
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


# ───────────────────────────── Local service for the app's button ─────────────────────────────


def make_server(
    port: int = DEFAULT_PORT,
    data_dir: Path = DATA_DIR,
    knowledge: Path = KNOWLEDGE_JSON,
    root: Path = UPDATES_DIR,
    snapshot: Path = SNAPSHOT,
    run_eval: bool = True,
    ask: Ask = llm.ask_json,
) -> ThreadingHTTPServer:
    lock = threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args) -> None:  # nothing is logged
            pass

        def _origin_ok(self) -> bool:
            origin = self.headers.get("Origin")
            return origin is None or bool(LOCAL_ORIGIN.match(origin))

        def _send(self, status: int, body: dict) -> None:
            data = json.dumps(body, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            origin = self.headers.get("Origin")
            if origin and LOCAL_ORIGIN.match(origin):
                self.send_header("Access-Control-Allow-Origin", origin)
                self.send_header("Vary", "Origin")
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_OPTIONS(self) -> None:
            if not self._origin_ok():
                return self._send(403, {"error": "origin not allowed"})
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin") or "")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Vary", "Origin")
            self.end_headers()

        def do_GET(self) -> None:
            if not self._origin_ok():
                return self._send(403, {"error": "origin not allowed"})
            if self.path == "/scan":
                return self._send(200, {**scan(data_dir, knowledge), "llmModel": llm.model_name() if llm.available() else None})
            return self._send(404, {"error": "not found"})

        def do_POST(self) -> None:
            if not self._origin_ok():
                return self._send(403, {"error": "origin not allowed"})
            length = int(self.headers.get("Content-Length") or 0)
            try:
                body = json.loads(self.rfile.read(length) or b"{}")
            except json.JSONDecodeError:
                return self._send(400, {"error": "invalid JSON"})
            if not lock.acquire(blocking=False):
                return self._send(409, {"error": "a check is already running"})
            try:
                if self.path == "/check":
                    return self._send(200, check(data_dir, knowledge, root, snapshot, run_eval, ask=ask))
                if self.path == "/apply":
                    version = apply(str(body.get("id", "")), str(body.get("by", "")), root, knowledge)
                    return self._send(200, {"version": version})
                return self._send(404, {"error": "not found"})
            except update.UpdateError as error:
                return self._send(422, {"error": str(error)})
            finally:
                lock.release()

    return ThreadingHTTPServer(("127.0.0.1", port), Handler)


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(prog="navkb agent")
    parser.add_argument("--serve", action="store_true", help="local service for the /kb-agent page")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT)
    args = parser.parse_args(argv)
    if not args.serve:
        try:
            print(json.dumps(check(), ensure_ascii=False, indent=2))
        except update.UpdateError as error:
            print(f"agent: {error}")
            return 1
        return 0
    remember_pages(scan()["files"])  # page snapshot of the current versions, before anything changes
    server = make_server(args.port)
    model = llm.model_name() if llm.available() else "none (NEBIUS_API_KEY or NEBIUS_MODEL missing: changed PDFs are listed for a human)"
    print(f"agent: listening on http://127.0.0.1:{args.port} (page /kb-agent of the app); model {model}; Ctrl+C to stop", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0
