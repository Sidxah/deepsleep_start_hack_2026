"""update.py (T24): an update agent that proposes a knowledge-base diff; a human applies it.

The demo update: a new version of the cantonal table where NE allows pneumococcal vaccination in
pharmacies. The copy lives in a temporary folder; the data pack is never written.
"""

import hashlib
import json
import shutil

import openpyxl
import pytest

from navkb import update
from navkb.paths import CANTONAL_TABLE, KNOWLEDGE_JSON, ROOT


def sha(path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def edited_table(tmp_path):
    """Copy of the cantonal table with NE | Pneumococcal set to "Allowed" (Rules row 103)."""
    copy = tmp_path / "new" / CANTONAL_TABLE.name
    copy.parent.mkdir()
    shutil.copy(CANTONAL_TABLE, copy)
    workbook = openpyxl.load_workbook(copy)
    rules = workbook["Rules"]
    for row in range(2, rules.max_row + 1):  # formulas lose their cached value when openpyxl saves
        if rules.cell(row, 2).value:
            rules.cell(row, 1).value = f"{rules.cell(row, 2).value}|{rules.cell(row, 4).value}"
    assert (rules.cell(103, 2).value, rules.cell(103, 4).value) == ("NE", "Pneumococcal")
    rules.cell(103, 5).value = "Allowed"
    rules.cell(103, 7).value = rules.cell(98, 7).value  # as NE influenza: no prescription under the general conditions
    rules.cell(103, 8).value = None
    rules.cell(103, 10).value = rules.cell(98, 10).value
    workbook.save(copy)
    return copy


GOLD_NE_PNEUMO = "04-b2-ne-67-pneumococcal-and-demo-cards.json"


def updated_gold(tmp_path):
    """The gold cases, with the NE pneumococcal case rewritten for the new table (pharmacy allowed)."""
    cases = tmp_path / "cases"
    shutil.copytree(ROOT / "eval" / "cases", cases)
    case = json.loads((cases / GOLD_NE_PNEUMO).read_text())
    case["expect"]["cards"]["pneumococcal"]["permission"] = "pharmacy_may_vaccinate"
    (cases / GOLD_NE_PNEUMO).write_text(json.dumps(case))
    return cases


@pytest.fixture(scope="module")
def proposals(tmp_path_factory, text_index):
    tmp_path = tmp_path_factory.mktemp("update")
    before = {"pack": sha(CANTONAL_TABLE), "kb": sha(KNOWLEDGE_JSON)}
    table = edited_table(tmp_path)
    stale = update.propose("T01", table, date="2026-12-05", root=tmp_path / "stale")
    fresh = update.propose("T01", table, date="2026-12-05", root=tmp_path / "fresh", cases_dir=updated_gold(tmp_path))
    return {"stale": stale, "fresh": fresh, "before": before}


@pytest.fixture(scope="module")
def proposal(proposals):
    return proposals["fresh"], proposals["before"]


def test_a_gold_case_written_on_the_old_table_is_a_safety_error_and_blocks_apply(proposals, tmp_path):
    data = json.loads((proposals["stale"] / "proposal.json").read_text())
    assert data["testsAfter"]["safetyErrors"] == 1
    assert "04-b2-ne-67" in (proposals["stale"] / "PROPOSAL.md").read_text()
    target = tmp_path / "knowledge.json"
    shutil.copy(KNOWLEDGE_JSON, target)
    with pytest.raises(update.UpdateError):
        update.apply(proposals["stale"], approved_by="x", target=target)


def test_demo_update_flips_ne_pneumococcal(proposal):
    folder, _ = proposal
    data = json.loads((folder / "proposal.json").read_text())
    assert data["status"] == "proposed" and data["sourceId"] == "T01"
    changed = {item["key"]: item for item in data["details"]["permissions"]}
    assert changed["NE|pneumococcal"]["before"] == "N" and changed["NE|pneumococcal"]["after"] == "Y"
    assert "C-NE-pneumococcal-status" in data["details"]["conflictsRemoved"]
    assert data["testsAfter"]["safetyErrors"] == 0
    assert "NE|pneumococcal" in (folder / "PROPOSAL.md").read_text()


def test_pack_and_knowledge_json_untouched_until_apply(proposal):
    _, before = proposal
    assert sha(CANTONAL_TABLE) == before["pack"]
    assert sha(KNOWLEDGE_JSON) == before["kb"]


def test_apply_bumps_version_and_logs_the_change(proposal, tmp_path):
    folder, _ = proposal
    target = tmp_path / "knowledge.json"
    shutil.copy(KNOWLEDGE_JSON, target)
    current = json.loads(target.read_text())
    update.apply(folder, approved_by="pharmacist-in-charge", target=target)
    applied = json.loads(target.read_text())
    assert applied["cantonPermissions"]["NE|pneumococcal"]["code"] == "Y"
    assert applied["knowledgeVersion"] != current["knowledgeVersion"]
    entry = applied["changeLog"][-1]
    assert entry["version"] == applied["knowledgeVersion"] and entry["approvedBy"] == "pharmacist-in-charge"
    assert entry["summary"]["de"] and entry["summary"]["fr"]


def test_apply_refuses_a_proposal_with_a_safety_error(proposal, tmp_path):
    folder, _ = proposal
    bad = tmp_path / "bad"
    shutil.copytree(folder, bad)
    data = json.loads((bad / "proposal.json").read_text())
    data["testsAfter"]["safetyErrors"] = 1
    (bad / "proposal.json").write_text(json.dumps(data))
    with pytest.raises(update.UpdateError):
        update.apply(bad, approved_by="x", target=tmp_path / "k.json")


def test_only_the_cantonal_table_can_be_updated_for_now(tmp_path):
    with pytest.raises(update.UpdateError):
        update.propose("D01", tmp_path / "x.pdf", date="2026-12-05", root=tmp_path)
