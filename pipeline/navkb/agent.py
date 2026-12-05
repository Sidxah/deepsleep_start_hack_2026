"""Knowledge-base agent: a button in the app asks it whether the source files changed (decision D30).

    python -m navkb agent --serve [--port 8766]    local service for the /kb-agent page (127.0.0.1 only)
    python -m navkb agent                          one check, printed as JSON

A file has changed when its sha256 differs from the one recorded in src/knowledge/knowledge.json
(`sources[].sha256`, and `sourcesSha256` for the metadata workbook): the knowledge base itself records
which version of each file it was built from, so the agent keeps no state of its own.

On a change, the agent builds a candidate knowledge base from the current files (the pipeline, in a
child process) and answers with one verdict:
  unchanged       no file changed: nothing is done.
  no_rule_change  a file changed but no permission, conflict or rule changes: knowledge.json is untouched.
  proposal        the cantonal table changes established rows: a proposal (same format as update.py,
                  with the gold eval before and after) waits for a human to apply it (D8).
  review_needed   the validator no longer finds a quote or a cell in the new file: the rules listed must
                  be re-read by a human; the agent proposes nothing (no model writes a rule).
For a changed PDF, the pages whose text changed are compared with a snapshot taken while the file still
matched the knowledge base; the rules citing those pages are listed for review, even when their quote is
still found (a verbatim quote does not prove that the condition around it is unchanged, D17).

Never writes the data pack. Writes knowledge.json only through update.apply(), with the name of the
person who approves. Logs nothing; answers hold ids, paths, hashes and validator messages only.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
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

from . import update
from .candidate import sources_fingerprint
from .metadata import sha256_of
from .paths import BUILD_DIR, DATA_DIR, KNOWLEDGE_JSON, ROOT, UPDATES_DIR, display
from .validate import rule_citations

PDF_FOLDER = "01_Official_documents"
METADATA_FILE = "04_Sources_metadata.xlsx"
SNAPSHOT = BUILD_DIR / "agent" / "pages.json"
DEFAULT_PORT = 8766
LOCAL_ORIGIN = re.compile(r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$")
PROPOSAL_ID = re.compile(r"^\d{4}-\d{2}-\d{2}-agent$")
MAX_ISSUES = 50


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


def page_hashes(path: Path) -> list[str]:
    """sha256 of the raw text of each page (detects which pages changed; the order of lines does not matter here)."""
    import pymupdf  # local import: scan() does not need it

    with pymupdf.open(path) as pdf:
        return [hashlib.sha256(page.get_text("text").encode("utf-8")).hexdigest() for page in pdf]


def _read_snapshot(snapshot: Path) -> dict:
    return json.loads(snapshot.read_text(encoding="utf-8")) if snapshot.exists() else {}


def remember_pages(files: list[dict], data_dir: Path = DATA_DIR, snapshot: Path = SNAPSHOT) -> None:
    """Page hashes of every PDF that still matches the knowledge base, kept to compare a later version."""
    known = _read_snapshot(snapshot)
    changed = False
    for item in files:
        if item["kind"] == "pdf" and item["status"] == "unchanged" and known.get(item["sourceId"], {}).get("sha256") != item["sha256"]:
            known[item["sourceId"]] = {"sha256": item["sha256"], "pages": page_hashes(data_dir / item["file"])}
            changed = True
    if changed:
        snapshot.parent.mkdir(parents=True, exist_ok=True)
        snapshot.write_text(json.dumps(known, indent=1) + "\n", encoding="utf-8")


def changed_pages(item: dict, data_dir: Path, snapshot: Path) -> list[int] | None:
    """Pages (base 1) whose text differs from the snapshot of the knowledge-base version; None without a snapshot."""
    before = _read_snapshot(snapshot).get(item["sourceId"])
    if not before or before["sha256"] != item["knownSha256"]:
        return None
    after = page_hashes(data_dir / item["file"])
    count = max(len(before["pages"]), len(after))
    return [i + 1 for i in range(count) if i >= len(before["pages"]) or i >= len(after) or before["pages"][i] != after[i]]


# ───────────────────────────── Check: candidate, diff, verdict ─────────────────────────────


def _candidate(folder: Path, data_dir: Path) -> tuple[Path, int]:
    """Build a candidate knowledge base from the current files, in a child process with its own build folder."""
    candidate = folder / "candidate" / "knowledge.json"
    env = {
        **os.environ,
        "NAVKB_DATA_DIR": str(data_dir),
        "NAVKB_BUILD_DIR": str(folder / "build"),
        "NAVKB_VALIDATION_REPORT": str(folder / "validation.json"),
        "PYTHONPATH": str(ROOT / "pipeline"),
        "PYTHONIOENCODING": "utf-8",  # Windows pipes default to cp1252
    }
    env.pop("NAVKB_CANTONAL_TABLE", None)  # the table is the one in the data folder
    child = subprocess.run(
        [sys.executable, "-m", "navkb", "candidate", str(candidate)], cwd=ROOT, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace"
    )
    (folder / "candidate.log").write_text(child.stdout + child.stderr, encoding="utf-8")
    return candidate, child.returncode


def check(
    data_dir: Path = DATA_DIR,
    knowledge: Path = KNOWLEDGE_JSON,
    root: Path = UPDATES_DIR,
    snapshot: Path = SNAPSHOT,
    run_eval: bool = True,
    date: str | None = None,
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
    }
    changed = [item for item in files if item["status"] in ("modified", "missing")]
    if not changed:
        if result["newFiles"]:
            result["verdict"] = "no_rule_change"  # a PDF missing from the metadata is not a source yet
        return {**result, "seconds": round(time.monotonic() - started, 1)}

    kb = _load(knowledge)
    cited = _cited_by(kb)
    for item in changed:
        if item["kind"] == "pdf" and item["status"] == "modified":
            pages = changed_pages(item, data_dir, snapshot)
            if pages is None:
                continue
            result["changedPages"][item["sourceId"]] = pages
            result["rulesOnChangedPages"] += [c["ruleId"] for c in cited.get(item["sourceId"], []) if c["page"] in pages]
    result["rulesOnChangedPages"] = sorted(set(result["rulesOnChangedPages"]))

    date = date or dt.date.today().isoformat()
    folder = root / f"{date}-agent"
    if folder.exists():
        shutil.rmtree(folder)
    folder.mkdir(parents=True)
    candidate, code = _candidate(folder, data_dir)
    report_file = folder / "validation.json"
    if code != 0:
        if not report_file.exists():
            raise AgentError(f"the candidate build failed: see {display(folder / 'candidate.log')}")
        report = json.loads(report_file.read_text(encoding="utf-8"))
        result["verdict"] = "review_needed"
        result["issues"] = [{"id": i["id"], "check": i["check"], "message": i["message"]} for i in report["issues"][:MAX_ISSUES]]
        result["issueCount"] = report["issueCount"]
        return {**result, "seconds": round(time.monotonic() - started, 1)}

    before, after = kb, _load(candidate)
    details = update._diff(before, after)
    if not (details["permissions"] or details["conflictsAdded"] or details["conflictsRemoved"] or details["rules"]):
        shutil.rmtree(folder)  # nothing to apply: leave nothing behind
        # pages cited by rules changed although every quote is still found: a human re-reads those rules
        result["verdict"] = "review_needed" if result["rulesOnChangedPages"] else "no_rule_change"
        return {**result, "seconds": round(time.monotonic() - started, 1)}

    empty = {"passed": 0, "total": 0, "safetyErrors": 0, "safetyDetails": []}
    source_ids = [item["sourceId"] for item in changed if item["sourceId"]]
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
    }
    (folder / "proposal.json").write_text(json.dumps(proposal, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (folder / "PROPOSAL.md").write_text(update._markdown(proposal), encoding="utf-8")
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
    return {**result, "seconds": round(time.monotonic() - started, 1)}


def apply(proposal_id: str, approved_by: str, root: Path = UPDATES_DIR, knowledge: Path = KNOWLEDGE_JSON) -> str:
    """A human applies a proposal of the agent (update.apply refuses a safety error or a missing name)."""
    if not PROPOSAL_ID.match(proposal_id or ""):
        raise AgentError("unknown proposal id")
    folder = root / proposal_id
    if not (folder / "proposal.json").exists():
        raise AgentError(f"proposal {proposal_id} not found: run the check again")
    return update.apply(folder, approved_by, target=knowledge)


# ───────────────────────────── Local service for the app's button ─────────────────────────────


def make_server(
    port: int = DEFAULT_PORT,
    data_dir: Path = DATA_DIR,
    knowledge: Path = KNOWLEDGE_JSON,
    root: Path = UPDATES_DIR,
    snapshot: Path = SNAPSHOT,
    run_eval: bool = True,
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
                return self._send(200, scan(data_dir, knowledge))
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
                    return self._send(200, check(data_dir, knowledge, root, snapshot, run_eval))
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
    print(f"agent: listening on http://127.0.0.1:{args.port} (page /kb-agent of the app); Ctrl+C to stop", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0
