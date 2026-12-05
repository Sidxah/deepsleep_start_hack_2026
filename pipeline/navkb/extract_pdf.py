"""Step 1 of pipeline 1: text of the official PDFs, page by page (no OCR, no model).

Output (gitignored working files):
  pipeline/build/text/<docId>/pNNN.txt   raw text of PDF page NNN (index base 1), blocks in reading order
  pipeline/build/text/<docId>/index.json {docId, file, sha256, pages, printedPages, ...}
  pipeline/build/text/index.json         the list of the per-document indexes

Reading order. pymupdf returns text blocks with their box. Several pages of D01 are set in two columns:
sorting by y alone would interleave the columns. Blocks are ordered as follows:
  - a block that crosses the middle of the page is "full width" (titles, tables, footnotes);
  - full-width blocks, top to bottom, cut the page into horizontal bands;
  - inside a band: the whole left column (top to bottom), then the whole right column.
The text inside a block is never reordered.

Document ids and file names come from 04_Sources_metadata.xlsx. The data pack is only read.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import pymupdf

from .metadata import MetadataRow, pdf_documents, sha256_of
from .paths import BUILD_DIR, TEXT_DIR, data_relative

CROSS_TOLERANCE = 5.0  # points around the middle of the page
MARGIN_SHARE = 0.11  # top and bottom share of the page where a printed page number is looked for
_PAGE_NUMBER = re.compile(r"^(?:Seite\s+)?(\d{1,3})(?:\s*(?:/|von)\s*\d{1,3})?$")


def _is_horizontal(line: dict) -> bool:
    dx, dy = line["dir"]
    return abs(dx - 1) < 0.01 and abs(dy) < 0.01


def text_blocks(page: pymupdf.Page) -> tuple[list[tuple[float, float, float, float, str]], list[str]]:
    """(horizontal blocks as (x0, y0, x1, y1, text), rotated lines) of a page, in PDF order.

    Rotated lines are the vertical margin label of D01 ("Richtlinien und Empfehlungen", "Februar 2026")
    and a few rotated table headers. They sit in the middle of a column by their y position, so they
    are kept apart and written at the end of the page instead of cutting a paragraph in two.
    """
    blocks: list[tuple[float, float, float, float, str]] = []
    rotated: list[str] = []
    for block in page.get_text("dict")["blocks"]:
        if block["type"] != 0:
            continue
        lines, boxes = [], []
        for line in block["lines"]:
            text = "".join(span["text"] for span in line["spans"])
            if not text.strip():
                continue
            if _is_horizontal(line):
                lines.append(text)
                boxes.append(line["bbox"])
            else:
                rotated.append(text.strip())
        if lines:
            x0 = min(box[0] for box in boxes)
            y0 = min(box[1] for box in boxes)
            x1 = max(box[2] for box in boxes)
            y1 = max(box[3] for box in boxes)
            blocks.append((x0, y0, x1, y1, "\n".join(lines)))
    return blocks, rotated


def ordered_blocks(page: pymupdf.Page) -> list[tuple[float, float, float, float, str]]:
    """Horizontal text blocks of a page in reading order: (x0, y0, x1, y1, text)."""
    middle = page.rect.width / 2
    full_width, left, right = [], [], []
    for block in text_blocks(page)[0]:
        x0, _y0, x1, _y1, _text = block
        if x0 < middle - CROSS_TOLERANCE and x1 > middle + CROSS_TOLERANCE:
            full_width.append(block)
        elif (x0 + x1) / 2 < middle:
            left.append(block)
        else:
            right.append(block)

    by_position = lambda block: (block[1], block[0])  # noqa: E731
    full_width.sort(key=by_position)
    left.sort(key=by_position)
    right.sort(key=by_position)

    ordered = []
    for separator in full_width + [None]:
        limit = float("inf") if separator is None else separator[1]
        for column in (left, right):
            while column and column[0][1] < limit:
                ordered.append(column.pop(0))
        if separator is not None:
            ordered.append(separator)
    return ordered


def page_text(page: pymupdf.Page) -> str:
    """Raw text of a page: blocks in reading order, one line break between blocks, rotated lines last."""
    parts = [block[4].strip("\n") for block in ordered_blocks(page)]
    parts.extend(text_blocks(page)[1])
    return "\n".join(parts) + "\n"


def printed_page_number(page: pymupdf.Page) -> int | None:
    """Page number printed in the header or footer, when there is exactly one candidate."""
    height = page.rect.height
    candidates: set[int] = set()
    for _x0, y0, _x1, y1, text, _number, block_type in page.get_text("blocks"):
        if block_type != 0:
            continue
        if not (y1 <= height * MARGIN_SHARE or y0 >= height * (1 - MARGIN_SHARE)):
            continue
        for line in text.splitlines():
            match = _PAGE_NUMBER.match(line.strip())
            if match:
                candidates.add(int(match.group(1)))
    return candidates.pop() if len(candidates) == 1 else None


def extract_document(document: MetadataRow, out_dir: Path = TEXT_DIR) -> dict:
    path = document.path
    assert path is not None
    target = out_dir / document.id
    target.mkdir(parents=True, exist_ok=True)
    for stale in target.glob("p*.txt"):
        stale.unlink()

    printed: dict[str, int | None] = {}
    with pymupdf.open(path) as pdf:
        pages = len(pdf)
        for index, page in enumerate(pdf, start=1):
            (target / f"p{index:03d}.txt").write_text(page_text(page), encoding="utf-8")
            printed[str(index)] = printed_page_number(page)

    found = {index: number for index, number in printed.items() if number is not None}
    mismatches = sorted(int(index) for index, number in found.items() if int(index) != number)
    info = {
        "docId": document.id,
        "file": data_relative(path),
        "sha256": sha256_of(path),
        "pages": pages,
        "extractor": f"pymupdf {pymupdf.__version__}",
        "printedPages": printed,
        "printedPagesFound": len(found),
        "printedPageEqualsIndex": (not mismatches) if found else None,
        "printedPageMismatches": mismatches,
    }
    (target / "index.json").write_text(json.dumps(info, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return info


def extract_all(out_dir: Path = TEXT_DIR) -> list[dict]:
    """Extract every PDF listed in the metadata. Returns the per-document indexes."""
    out_dir.mkdir(parents=True, exist_ok=True)
    indexes = [extract_document(document, out_dir) for document in pdf_documents()]
    (out_dir / "index.json").write_text(
        json.dumps(indexes, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    return indexes


def load_index(out_dir: Path = TEXT_DIR) -> dict[str, dict]:
    """docId -> index entry (pages, sha256, ...). Extracts first if nothing was extracted yet."""
    index_file = out_dir / "index.json"
    if not index_file.exists():
        extract_all(out_dir)
    return {entry["docId"]: entry for entry in json.loads(index_file.read_text(encoding="utf-8"))}


def read_page(doc_id: str, page: int, out_dir: Path = TEXT_DIR) -> str:
    """Raw extracted text of one page (base 1)."""
    return (out_dir / doc_id / f"p{page:03d}.txt").read_text(encoding="utf-8")


def main(argv: list[str]) -> int:
    indexes = extract_all()
    for info in indexes:
        if info["printedPageEqualsIndex"] is None:
            printed = "no printed page number found"
        elif info["printedPageEqualsIndex"]:
            printed = f"printed page = PDF index on {info['printedPagesFound']}/{info['pages']} pages"
        else:
            printed = f"printed page DIFFERS from PDF index on pages {info['printedPageMismatches']}"
        print(f"extract {info['docId']}: {info['pages']} pages, sha256 {info['sha256'][:12]}…, {printed}")
    print(f"extract: text written to {TEXT_DIR.relative_to(BUILD_DIR.parent.parent)}")
    return 0
