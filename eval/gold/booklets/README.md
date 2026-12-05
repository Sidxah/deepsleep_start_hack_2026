# Booklet reader reference (gold)

One file per booklet of the data pack (`docs/case/data/03_Vaccination_booklets/`), read on the photos at 2.5x to 12x zoom. **No name or address** in these files: photos are listed by suffix (`p1-2`), the bench finds `<id>_*_<suffix>.jpg`. Scored by `eval/booklets.ts`.

## Format
- `header.birthDate`, `header.postcode`: what the reader must transcribe (they set the age and canton of every result card).
- `entries[]`, one per vaccination date (a card row holding two dates is two entries):
  - `page`: index in `pages`;
  - `section`: printed table type (`dtp_polio`, `mmr`, `tbe`, `influenza`, `basic` = card grid "Basisimpfungen", `other`);
  - `dates`: accepted ISO readings (several = the handwriting allows each; `"1977"` year only; `"2013-06"` day unreadable);
  - `product`: keywords that must all appear in the product text (`"comi"` for Comirnaty, because handwritten "rn" often reads as "m");
  - `lot`: lot as written, `null` = no lot on the line; with `lotUnclear: true` the lot is not scored (it may still hold the best reading);
  - `exp`: EXP of the printed label; `note`: dose or provenance note; `mustRead`: exact text that must be read;
  - `mustFlag`: the reader must raise a date warning; `columns`: X-marked card columns (header prefixes); `child`: childhood entry on a real card (README of the pack: read, not counted for adult recommendations); `trap`: free comment.
- `sectionsEmpty`: tables photographed but empty. A table that is not photographed is not listed.

## Split (fixed before any model output was looked at)
- **tuning** = B1, B2, B3, B7 (Italian), B8 (card), R1 (real card): used to choose and tune the reader.
- **held-out** = B4, B5, B9, B10 (card, blurry), B11, R2 (real card): measured once, with a frozen configuration (phase 6).

## Double check and corrections (05.12.2026)
Every file was re-read against the photos by an independent reader that read the photos first. Corrections made:
- **B3-11**: the variant is "LP.8.1" (the second dot sits low between 8 and 1), not "LP.81". The earlier bench of 05.12 morning wrongly counted Kimi-K3 and Inkling as "correcting" it.
- B1-04: "5J1.93" uses the same 1-glyph as B1-12 → January or November accepted.
- Comirnaty keyword relaxed to `comi` on 16 handwritten entries; B9-01..05 keywords `teper` / `tpa` (cursive D reads like B).
- B8-02, B8-06: best lot reading kept (still not scored); R1-09, R1-10, R1-11, R1-20: lots readable, now scored; R2-22 lot 8 vs B → not scored.
- B10-09, B10-10: the X sits one column left of the handwritten "Grippe" / "Covid" headers → columns not scored. B10-10 variant too blurry to decide between LP.8.1 and LP.81 → not scored.
- R1: X-marked columns added on 8 entries; trap notes added (B1-10, B3-15..17, B4-03, B4-04, B9-05).
- Scoring conventions from the check: lots compare letter O and digit 0 as equal; a warning on a line with a `trap` is not counted as a false alert.
- After the held-out runs 1 and 2 (Sat 15:41): card columns are matched in either language of the bilingual header ("Starrkrampf - Tetanus"); this only turned some held-out column results from flagged to ok, no silent result changed.
