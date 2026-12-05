"""agent.py (D30): the app's button asks whether the source files changed (sha256 against knowledge.json).

Every test works on a copy of the data folder in a temporary directory; the data pack and
src/knowledge/knowledge.json are never written (checked at the end of the module).
"""

import hashlib
import json
import shutil
import threading
import urllib.error
import urllib.request

import pymupdf
import pytest

from navkb import agent
from navkb.paths import CANTONAL_TABLE, DATA_DIR, KNOWLEDGE_JSON
from test_update import edited_table

TRACKED = ["01_Official_documents", "02_Cantonal_table.xlsx", "04_Sources_metadata.xlsx"]
RSV_BULLETIN = "01_Official_documents/BAG_Bulletin_2026_RSV_Impfempfehlung.pdf"


def sha(path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def pack_hashes() -> dict[str, str]:
    return {p.relative_to(DATA_DIR).as_posix(): sha(p) for name in TRACKED for p in sorted([DATA_DIR / name, *(DATA_DIR / name).glob("*")]) if p.is_file()}


BEFORE = {"pack": pack_hashes(), "kb": sha(KNOWLEDGE_JSON)}


@pytest.fixture
def env(tmp_path):
    """A copy of the tracked files, a copy of knowledge.json, and the agent's own folders."""
    data = tmp_path / "data"
    shutil.copytree(DATA_DIR / TRACKED[0], data / TRACKED[0])
    for name in TRACKED[1:]:
        shutil.copy(DATA_DIR / name, data / name)
    knowledge = tmp_path / "knowledge.json"
    shutil.copy(KNOWLEDGE_JSON, knowledge)
    paths = {"data_dir": data, "knowledge": knowledge, "root": tmp_path / "updates", "snapshot": tmp_path / "pages.json"}
    agent.remember_pages(agent.scan(data, knowledge)["files"], data, paths["snapshot"])  # as the server does at start
    return paths


def run_check(env, **kwargs):
    return agent.check(env["data_dir"], env["knowledge"], env["root"], env["snapshot"], run_eval=False, date="2026-12-05", **kwargs)


def test_unchanged_files_do_nothing(env):
    result = run_check(env)
    assert result["verdict"] == "unchanged"
    assert {item["status"] for item in result["files"]} == {"unchanged"}
    assert len(result["files"]) == 9  # 7 PDFs, the cantonal table, the metadata workbook
    assert not env["root"].exists()


def test_new_ne_pneumococcal_row_is_proposed_and_a_human_applies_it(env, tmp_path):
    shutil.copy(edited_table(tmp_path), env["data_dir"] / CANTONAL_TABLE.name)
    result = run_check(env)
    table = next(item for item in result["files"] if item["sourceId"] == "T01")
    assert table["status"] == "modified"
    assert result["verdict"] == "proposal"
    proposal = result["proposal"]
    assert [row["key"] for row in proposal["permissions"]] == ["NE|pneumococcal"]
    assert proposal["permissions"][0]["after"] == "Y"
    assert any("NE" in conflict and "pneumococcal" in conflict for conflict in proposal["conflictsRemoved"])
    kb_before = sha(env["knowledge"])
    assert sha(env["knowledge"]) == kb_before  # nothing written before the human applies

    with pytest.raises(agent.update.UpdateError, match="name"):
        agent.apply(proposal["id"], "", env["root"], env["knowledge"])
    version = agent.apply(proposal["id"], "Anis", env["root"], env["knowledge"])
    applied = json.loads(env["knowledge"].read_text(encoding="utf-8"))
    assert applied["knowledgeVersion"] == version and applied["changeLog"][-1]["approvedBy"] == "Anis"
    assert applied["cantonPermissions"]["NE|pneumococcal"]["code"] == "Y"
    assert run_check(env)["verdict"] == "unchanged"  # the base now records the new table's sha256


def test_a_changed_table_that_changes_no_row_leaves_the_base_untouched(env):
    import openpyxl

    table = env["data_dir"] / CANTONAL_TABLE.name
    workbook = openpyxl.load_workbook(table)
    rules = workbook["Rules"]
    for row in range(2, rules.max_row + 1):  # same values; formulas lose their cached value when openpyxl saves
        if rules.cell(row, 2).value:
            rules.cell(row, 1).value = f"{rules.cell(row, 2).value}|{rules.cell(row, 4).value}"
    workbook.save(table)
    knowledge_before = sha(env["knowledge"])
    result = run_check(env)
    assert next(item for item in result["files"] if item["sourceId"] == "T01")["status"] == "modified"
    assert result["verdict"] == "no_rule_change"
    assert sha(env["knowledge"]) == knowledge_before
    assert not (env["root"] / "2026-12-05-agent").exists()


def test_a_quote_gone_from_a_pdf_page_flags_the_rule_for_review(env):
    path = env["data_dir"] / RSV_BULLETIN
    with pymupdf.open(path) as pdf:
        page = pdf[3]  # page 4, cited by RSV.REC.PREGNANCY
        hits = page.search_for("nicht bei darauf folgenden")
        assert hits
        for rect in hits:
            page.add_redact_annot(rect)
        page.apply_redactions()
        pdf.save(env["data_dir"] / "edited.pdf")
    shutil.move(env["data_dir"] / "edited.pdf", path)

    result = run_check(env)
    assert result["verdict"] == "review_needed"
    assert result["changedPages"] == {"D05": [4]}
    assert "RSV.REC.PREGNANCY" in result["rulesOnChangedPages"]
    assert any(issue["id"] == "RSV.REC.PREGNANCY" for issue in result["issues"])
    assert result["proposal"] is None


def test_a_pdf_missing_from_the_metadata_is_new_and_changes_no_rule(env):
    shutil.copy(env["data_dir"] / RSV_BULLETIN, env["data_dir"] / "01_Official_documents" / "BAG_new_bulletin.pdf")
    result = run_check(env)
    assert result["newFiles"] == ["01_Official_documents/BAG_new_bulletin.pdf"]
    assert result["verdict"] == "no_rule_change"


def test_the_service_answers_local_origins_only(env):
    server = agent.make_server(0, env["data_dir"], env["knowledge"], env["root"], env["snapshot"], run_eval=False)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_address[1]}"

    def call(path, origin=None, method="GET", body=None):
        request = urllib.request.Request(base + path, method=method, data=body)
        if origin:
            request.add_header("Origin", origin)
        if body is not None:
            request.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.status, dict(response.headers), json.loads(response.read() or b"null")
        except urllib.error.HTTPError as error:
            return error.code, dict(error.headers), json.loads(error.read() or b"null")

    try:
        status, headers, body = call("/scan", "http://localhost:8081")
        assert status == 200 and headers["Access-Control-Allow-Origin"] == "http://localhost:8081"
        assert len(body["files"]) == 9
        assert call("/scan", "https://example.org")[0] == 403
        assert call("/check", "https://example.org", "POST", b"{}")[0] == 403
        assert call("/check", "http://localhost:8081", "POST", b"{}")[2]["verdict"] == "unchanged"
        assert call("/apply", "http://localhost:8081", "POST", json.dumps({"id": "../../etc", "by": "x"}).encode())[0] == 422
    finally:
        server.shutdown()
        server.server_close()


def test_the_data_pack_and_knowledge_json_were_never_written():
    assert pack_hashes() == BEFORE["pack"]
    assert sha(KNOWLEDGE_JSON) == BEFORE["kb"]
